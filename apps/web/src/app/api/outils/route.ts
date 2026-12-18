import { freeToolRequestSchema } from "@swaycall/shared";
import { isMarketingPath } from "@swaycall/shared/marketing";
import { tools } from "@/components/marketing/tools";
import { openaiConfigured, serverEnv } from "@/lib/server/env";
import { aiToolPaths, cleanToolText, toolInput, toolInstructions, toolResultSchema } from "@/lib/server/free-tools";
import { createStructuredResponse } from "@/lib/server/openai";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";

const json = (status: number, body: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

/**
 * Outils gratuits du site public : génère le résultat avec l'IA.
 * Sans inscription, donc limité par adresse IP et par un plafond global quotidien.
 * Rien n'est enregistré : ni le texte saisi, ni le résultat (store: false côté OpenAI).
 * En cas de refus (503, 429), la page affiche le modèle classique de l'outil.
 */
export async function POST(request: Request) {
  // Uniquement depuis nos propres pages.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return json(403, { error: "forbidden" });
  if (!openaiConfigured()) return json(503, { error: "unavailable" });

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 25_000) return json(400, { error: "bad_request" });
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: "bad_request" });
  }
  const parsed = freeToolRequestSchema.safeParse(body);
  if (!parsed.success) return json(400, { error: "bad_request" });
  const { path, values } = parsed.data;
  if (!isMarketingPath(path) || !aiToolPaths.has(path) || !tools[path]?.ai) return json(400, { error: "bad_request" });

  // Mêmes contraintes que le formulaire : nombre de champs, longueur, choix proposés.
  const tool = tools[path]!;
  if (values.length !== tool.fields.length) return json(400, { error: "bad_request" });
  const invalid = tool.fields.some((field, i) => {
    const value = values[i].trim();
    if (!value) return !field.optional;
    if (value.length > (field.multiline ? 20_000 : 240)) return true;
    return field.choices ? !field.choices.includes(value) : false;
  });
  if (invalid) return json(400, { error: "bad_request" });

  const ip = await clientIp();
  if (!(await rateLimit(`free-tool-burst:${ip}`, 4, 60))) return json(429, { error: "limit" });
  if (!(await rateLimit(`free-tool:${ip}`, serverEnv.freeToolsMaxPerIp, 86_400))) return json(429, { error: "limit" });
  if (!(await rateLimit("free-tool-global", serverEnv.freeToolsMaxDaily, 86_400))) return json(503, { error: "unavailable" });

  try {
    const result = await createStructuredResponse<{ text: string }>({
      instructions: toolInstructions(path)!,
      input: toolInput(
        tool.fields.map((f) => f.label),
        values.map((v) => v.trim()),
      ),
      schemaName: "outil_gratuit",
      schema: toolResultSchema,
      model: serverEnv.freeToolsModel,
      maxOutputTokens: 2000,
      timeoutMs: 30_000,
      promptCacheKey: `outil:${path}`,
    });
    const text = cleanToolText(result.text ?? "");
    if (!text) throw new Error("empty_result");
    return json(200, { text });
  } catch (e) {
    logError("free-tool", e, { path });
    return json(503, { error: "unavailable" });
  }
}
