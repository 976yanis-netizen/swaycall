import { extensionTokenRequestSchema, type ExtensionTokenResponse } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  BAD_REQUEST,
  RATE_LIMITED,
  REFRESH_TOKEN_TTL_SECONDS,
  SERVER_ERROR,
  apiError,
  apiJson,
  randomToken,
  readJson,
  safeEqual,
  sha256,
  sha256Base64Url,
} from "@/lib/server/extension-auth";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";

const INVALID_GRANT = () => apiError(400, "invalid_grant", "Association expirée ou invalide. Reconnecte l'extension.");

/** Échange un code d'autorisation (PKCE) ou un jeton de rafraîchissement contre de nouveaux jetons. */
export async function POST(request: Request) {
  const ip = await clientIp();
  if (!(await rateLimit(`ext-token:${ip}`, 30, 300))) return RATE_LIMITED();

  let body: unknown;
  try {
    body = await readJson(request, 4096);
  } catch {
    return BAD_REQUEST();
  }
  const parsed = extensionTokenRequestSchema.safeParse(body);
  if (!parsed.success) return BAD_REQUEST();
  const admin = createAdminClient();
  const now = new Date();

  try {
    let userId: string;
    let label = "Extension Chrome";

    if (parsed.data.grant_type === "authorization_code") {
      const { code, code_verifier, extension_id } = parsed.data;
      // Consommation atomique : un code ne peut servir qu'une fois.
      const { data: row } = await admin
        .from("extension_auth_codes")
        .update({ used_at: now.toISOString() })
        .eq("code_hash", sha256(code))
        .is("used_at", null)
        .gt("expires_at", now.toISOString())
        .select("user_id, code_challenge, extension_id")
        .maybeSingle();
      if (!row) return INVALID_GRANT();
      if (!safeEqual(sha256Base64Url(code_verifier), row.code_challenge) || row.extension_id !== extension_id) return INVALID_GRANT();
      userId = row.user_id;
      const ua = request.headers.get("user-agent") ?? "";
      const os = /CrOS/.test(ua) ? "ChromeOS" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : null;
      label = os ? `Chrome sur ${os}` : "Extension Chrome";
    } else {
      // Rotation du jeton de rafraîchissement : l'ancienne session est remplacée.
      const { data: session } = await admin
        .from("extension_sessions")
        .update({ revoked_at: now.toISOString() })
        .eq("refresh_token_hash", sha256(parsed.data.refresh_token))
        .is("revoked_at", null)
        .gt("refresh_expires_at", now.toISOString())
        .select("user_id, label")
        .maybeSingle();
      if (!session) return INVALID_GRANT();
      userId = session.user_id;
      label = session.label;
    }

    const { data: member } = await admin.from("workspace_members").select("workspace_id").eq("user_id", userId).single();
    if (!member) return INVALID_GRANT();

    const accessToken = randomToken();
    const refreshToken = randomToken();
    const accessExpiresAt = new Date(now.getTime() + ACCESS_TOKEN_TTL_SECONDS * 1000).toISOString();
    const refreshExpiresAt = new Date(now.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000).toISOString();
    const { data: created, error } = await admin
      .from("extension_sessions")
      .insert({
        user_id: userId,
        workspace_id: member.workspace_id,
        label,
        access_token_hash: sha256(accessToken),
        access_expires_at: accessExpiresAt,
        refresh_token_hash: sha256(refreshToken),
        refresh_expires_at: refreshExpiresAt,
        last_used_at: now.toISOString(),
      })
      .select("id")
      .single();
    if (error) throw error;

    if (parsed.data.grant_type === "authorization_code") {
      await admin.rpc("notify_user", {
        p_user_id: userId,
        p_kind: "extension_connected",
        p_title: "Extension connectée",
        p_body: `${label} est maintenant associée à ton compte.`,
        p_link: "/extension",
      });
    }

    const response: ExtensionTokenResponse = { accessToken, accessExpiresAt, refreshToken, refreshExpiresAt, sessionId: created.id };
    return apiJson(response);
  } catch (e) {
    logError("ext-token", e);
    return SERVER_ERROR();
  }
}
