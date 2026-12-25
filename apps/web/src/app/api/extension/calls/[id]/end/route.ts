import { endCallSchema } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { BAD_REQUEST, NOT_FOUND, SERVER_ERROR, UNAUTHORIZED, apiJson, authenticateExtension, readJson } from "@/lib/server/extension-auth";
import { loadOwnedCall } from "@/lib/server/extension-calls";
import { logError } from "@/lib/server/log";

/** Termine un appel et notifie l'utilisateur. Idempotent. */
export async function POST(request: Request, ctx: RouteContext<"/api/extension/calls/[id]/end">) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  const { id } = await ctx.params;
  const call = await loadOwnedCall(auth, id);
  if (!call) return NOT_FOUND();
  if (call.status !== "live") return apiJson({ ok: true, alreadyEnded: true });

  let body: unknown;
  try {
    body = await readJson(request, 2048);
  } catch {
    return BAD_REQUEST();
  }
  const parsed = endCallSchema.safeParse(body);
  if (!parsed.success) return BAD_REQUEST();

  try {
    const admin = createAdminClient();
    const now = new Date();
    // La durée est bornée par l'horloge serveur pour éviter les valeurs incohérentes.
    const serverElapsed = Math.max(0, Math.round((now.getTime() - new Date(call.started_at).getTime()) / 1000));
    const duration = Math.min(parsed.data.durationSeconds, serverElapsed + 5);
    // Fin réelle de l'appel : la demande peut arriver bien après, quand l'extension a dû réessayer.
    const { error } = await admin
      .from("calls")
      .update({ status: parsed.data.status, ended_at: new Date(new Date(call.started_at).getTime() + duration * 1000).toISOString(), duration_seconds: duration })
      .eq("id", call.id)
      .eq("status", "live");
    if (error) throw error;

    const { count } = await admin.from("transcript_segments").select("id", { count: "exact", head: true }).eq("call_id", call.id);
    await admin.rpc("notify_user", {
      p_user_id: auth.userId,
      p_kind: "call_completed",
      p_title: "Appel terminé",
      p_body: `« ${call.title.slice(0, 120)} » est enregistré dans ton historique.`,
      p_link: `/appels/${call.id}`,
    });
    if ((count ?? 0) > 0) {
      await admin.rpc("notify_user", {
        p_user_id: auth.userId,
        p_kind: "transcript_ready",
        p_title: "Transcription disponible",
        p_body: `${count} segment${(count ?? 0) > 1 ? "s" : ""} enregistré${(count ?? 0) > 1 ? "s" : ""}${call.transcription_mode === "demo" ? " (démonstration)" : ""}.`,
        p_link: `/appels/${call.id}`,
      });
    }
    return apiJson({ ok: true });
  } catch (e) {
    logError("ext-end-call", e);
    return SERVER_ERROR();
  }
}
