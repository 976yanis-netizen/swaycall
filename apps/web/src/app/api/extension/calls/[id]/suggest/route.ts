import { suggestRequestSchema, type Suggestion } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { openaiConfigured, serverEnv } from "@/lib/server/env";
import { BAD_REQUEST, NOT_FOUND, RATE_LIMITED, UNAUTHORIZED, apiError, apiJson, authenticateExtension, readJson } from "@/lib/server/extension-auth";
import { loadOwnedCall } from "@/lib/server/extension-calls";
import { rateLimit } from "@/lib/server/rate-limit";
import { generateOpenAISuggestions } from "@/lib/server/suggestion-engine";
import { logError } from "@/lib/server/log";

/**
 * Moteur de suggestions EXPÉRIMENTAL (OpenAI), activé par SUGGESTIONS_ENGINE=openai.
 * Une liste vide veut dire « rien d'utile à dire » : l'extension se tait. En cas d'erreur, `failed` la distingue
 * d'un silence voulu et l'extension utilise son moteur de secours.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/extension/calls/[id]/suggest">) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  if (!openaiConfigured() || serverEnv.suggestionsEngine !== "openai") {
    return apiError(409, "engine_disabled", "Le moteur expérimental n'est pas activé.");
  }
  const { id } = await ctx.params;
  const call = await loadOwnedCall(auth, id);
  if (!call) return NOT_FOUND();
  if (call.status !== "live" || call.suggestion_mode !== "openai") return apiError(409, "engine_disabled", "Le moteur expérimental n'est pas actif pour cet appel.");
  if (!(await rateLimit(`ext-suggest:${call.id}`, 900, 3600))) return RATE_LIMITED();
  if (!(await rateLimit(`ext-suggest-daily:${auth.userId}`, serverEnv.maxDailySuggestions, 86400))) return RATE_LIMITED();

  let body: unknown;
  try {
    body = await readJson(request, 64 * 1024);
  } catch {
    return BAD_REQUEST();
  }
  const parsed = suggestRequestSchema.safeParse(body);
  if (!parsed.success) return BAD_REQUEST();

  try {
    const suggestions: Suggestion[] = await generateOpenAISuggestions(auth.workspaceId, call, parsed.data);
    await createAdminClient().from("ai_usage").insert({ user_id: auth.userId, call_id: call.id, kind: "suggestion", quantity: 1 });
    return apiJson({ suggestions });
  } catch (e) {
    logError("ext-suggest", e);
    return apiJson({ suggestions: [], failed: true });
  }
}
