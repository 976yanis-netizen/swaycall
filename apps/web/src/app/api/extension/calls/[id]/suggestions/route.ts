import { z } from "zod";
import { suggestionsBatchSchema } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { BAD_REQUEST, NOT_FOUND, RATE_LIMITED, SERVER_ERROR, UNAUTHORIZED, apiJson, authenticateExtension, readJson } from "@/lib/server/extension-auth";
import { loadOwnedCall } from "@/lib/server/extension-calls";
import { rateLimit } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";

/** Enregistre les suggestions affichées pendant l'appel (pour l'historique). */
export async function POST(request: Request, ctx: RouteContext<"/api/extension/calls/[id]/suggestions">) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  const { id } = await ctx.params;
  const call = await loadOwnedCall(auth, id);
  if (!call) return NOT_FOUND();
  if (!(await rateLimit(`ext-suggestions:${call.id}`, 300, 3600))) return RATE_LIMITED();

  let body: unknown;
  try {
    body = await readJson(request, 128 * 1024);
  } catch {
    return BAD_REQUEST();
  }
  const parsed = suggestionsBatchSchema.safeParse(body);
  if (!parsed.success) return BAD_REQUEST();
  try {
    const rows = parsed.data.suggestions.map((s) => ({
      call_id: call.id,
      workspace_id: call.workspace_id,
      kind: s.kind,
      title: s.title,
      body: s.body,
      trigger_text: s.triggerText ?? null,
      offset_ms: s.offsetMs,
      client_id: s.clientId,
      // Le moteur réel n'est accepté que si l'appel a été ouvert avec ce mode.
      engine: s.engine === "openai" && call.suggestion_mode === "openai" ? ("openai" as const) : ("demo" as const),
    }));
    const { error } = await createAdminClient().from("suggestions").upsert(rows, { onConflict: "call_id,client_id", ignoreDuplicates: true });
    if (error) throw error;
    return apiJson({ saved: rows.length });
  } catch (e) {
    logError("ext-suggestions", e);
    return SERVER_ERROR();
  }
}

const feedbackSchema = z.object({
  clientId: z.string().min(1).max(120),
  feedback: z.enum(["useful", "not_useful"]).nullable(),
});

/** Retour de l'utilisateur sur une suggestion (utile / pas utile). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/extension/calls/[id]/suggestions">) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  const { id } = await ctx.params;
  const call = await loadOwnedCall(auth, id);
  if (!call) return NOT_FOUND();
  if (!(await rateLimit(`ext-feedback:${call.id}`, 300, 3600))) return RATE_LIMITED();
  let body: unknown;
  try {
    body = await readJson(request, 1024);
  } catch {
    return BAD_REQUEST();
  }
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) return BAD_REQUEST();
  const { error } = await createAdminClient()
    .from("suggestions")
    .update({ feedback: parsed.data.feedback })
    .eq("call_id", call.id)
    .eq("workspace_id", call.workspace_id)
    .eq("client_id", parsed.data.clientId);
  if (error) {
    logError("ext-suggestion-feedback", error);
    return SERVER_ERROR();
  }
  return apiJson({ ok: true });
}
