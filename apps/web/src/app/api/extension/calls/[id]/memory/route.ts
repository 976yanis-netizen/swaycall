import { callMemoryRequestSchema } from "@swaycall/shared";
import { openaiConfigured, serverEnv } from "@/lib/server/env";
import { BAD_REQUEST, NOT_FOUND, RATE_LIMITED, UNAUTHORIZED, apiError, apiJson, authenticateExtension, readJson } from "@/lib/server/extension-auth";
import { loadOwnedCall } from "@/lib/server/extension-calls";
import { rateLimit } from "@/lib/server/rate-limit";
import { updateCallMemory } from "@/lib/server/call-memory";
import { logError } from "@/lib/server/log";

/**
 * Met à jour la mémoire de l'appel (résumé structuré depuis le début) à partir des nouveaux échanges.
 * Rien n'est stocké côté serveur : l'extension garde la mémoire pendant l'appel et la renvoie à chaque suggestion.
 * En cas d'erreur, renvoie la mémoire reçue inchangée.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/extension/calls/[id]/memory">) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  if (!openaiConfigured() || serverEnv.suggestionsEngine !== "openai") {
    return apiError(409, "engine_disabled", "Le moteur expérimental n'est pas activé.");
  }
  const { id } = await ctx.params;
  const call = await loadOwnedCall(auth, id);
  if (!call) return NOT_FOUND();
  if (call.status !== "live" || call.suggestion_mode !== "openai") return apiError(409, "engine_disabled", "Le moteur expérimental n'est pas actif pour cet appel.");
  if (!(await rateLimit(`ext-memory:${call.id}`, 120, 3600))) return RATE_LIMITED();

  let body: unknown;
  try {
    body = await readJson(request, 128 * 1024);
  } catch {
    return BAD_REQUEST();
  }
  const parsed = callMemoryRequestSchema.safeParse(body);
  if (!parsed.success) return BAD_REQUEST();

  try {
    const memory = await updateCallMemory(call.id, parsed.data);
    return apiJson({ memory });
  } catch (e) {
    logError("ext-memory", e);
    return apiJson({ memory: parsed.data.memory });
  }
}
