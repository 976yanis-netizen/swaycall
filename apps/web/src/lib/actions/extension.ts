"use server";

import { z } from "zod";
import { getActionContext } from "@/lib/server/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { serverEnv } from "@/lib/server/env";
import { AUTH_CODE_TTL_SECONDS, randomToken, sha256 } from "@/lib/server/extension-auth";
import { rateLimit } from "@/lib/server/rate-limit";
import { GENERIC_ERROR, UNAUTHENTICATED, fail, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";

const schema = z.object({
  challenge: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  extensionId: z.string().regex(/^[a-p]{32}$/),
});

/**
 * Étape d'autorisation (type OAuth + PKCE) : l'utilisateur connecté approuve l'extension.
 * Le code renvoyé est inutilisable sans le "code_verifier" que seule l'extension détient.
 */
export async function authorizeExtension(values: { challenge: string; extensionId: string }): Promise<ActionResult<{ code: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = schema.safeParse(values);
  if (!parsed.success) return fail("Demande d'association invalide. Relance-la depuis l'extension.");
  const { challenge, extensionId } = parsed.data;
  if (serverEnv.allowedExtensionIds.length > 0 && !serverEnv.allowedExtensionIds.includes(extensionId)) {
    return fail("Cette extension n'est pas reconnue par SwayCall.");
  }
  if (!(await rateLimit(`ext-authorize:${ctx.user.id}`, 10, 600))) return fail("Trop de tentatives. Patiente quelques minutes.");

  const code = randomToken(32);
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("extension_auth_codes").insert({
      code_hash: sha256(code),
      user_id: ctx.user.id,
      code_challenge: challenge,
      extension_id: extensionId,
      expires_at: new Date(Date.now() + AUTH_CODE_TTL_SECONDS * 1000).toISOString(),
    });
    if (error) throw error;
  } catch (e) {
    logError("extension.authorize", e);
    return GENERIC_ERROR;
  }
  return { ok: true, data: { code } };
}
