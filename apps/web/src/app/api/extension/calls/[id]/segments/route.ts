import { segmentsBatchSchema } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { BAD_REQUEST, NOT_FOUND, RATE_LIMITED, SERVER_ERROR, UNAUTHORIZED, apiError, apiJson, authenticateExtension, readJson } from "@/lib/server/extension-auth";
import { loadOwnedCall } from "@/lib/server/extension-calls";
import { rateLimit } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";

/** Sauvegarde idempotente des segments finalisés (renvois après coupure réseau acceptés). */
export async function POST(request: Request, ctx: RouteContext<"/api/extension/calls/[id]/segments">) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  const { id } = await ctx.params;
  const call = await loadOwnedCall(auth, id);
  if (!call) return NOT_FOUND();
  if (call.status !== "live" && Date.now() - new Date(call.started_at).getTime() > 7 * 3600 * 1000) {
    return apiError(409, "call_closed", "Cet appel est terminé.");
  }
  if (!(await rateLimit(`ext-segments:${call.id}`, 600, 3600))) return RATE_LIMITED();

  let body: unknown;
  try {
    body = await readJson(request, 512 * 1024);
  } catch {
    return BAD_REQUEST();
  }
  const parsed = segmentsBatchSchema.safeParse(body);
  if (!parsed.success) return BAD_REQUEST();

  try {
    const rows = parsed.data.segments.map((s) => ({
      call_id: call.id,
      workspace_id: call.workspace_id,
      source: s.source,
      text: s.text,
      offset_ms: s.offsetMs,
      client_id: s.clientId,
      is_demo: call.transcription_mode === "demo",
    }));
    const { error } = await createAdminClient().from("transcript_segments").upsert(rows, { onConflict: "call_id,client_id", ignoreDuplicates: true });
    if (error) throw error;
    return apiJson({ saved: rows.length });
  } catch (e) {
    logError("ext-segments", e);
    return SERVER_ERROR();
  }
}
