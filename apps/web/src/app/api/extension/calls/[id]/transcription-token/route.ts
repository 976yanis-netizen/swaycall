import { z } from "zod";
import type { TranscriptionGrant } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { openaiConfigured, realTranscriptionConfigured, serverEnv } from "@/lib/server/env";
import { createTranscriptionClientSecret } from "@/lib/server/openai";
import { createScribeToken } from "@/lib/server/elevenlabs";
import { BAD_REQUEST, NOT_FOUND, RATE_LIMITED, UNAUTHORIZED, apiError, apiJson, authenticateExtension, readJson } from "@/lib/server/extension-auth";
import { loadOwnedCall } from "@/lib/server/extension-calls";
import { rateLimit } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";

const bodySchema = z.object({ source: z.enum(["user", "prospect"]) });

/**
 * Délivre un accès de transcription pour une source audio d'un appel en cours.
 * Garde-fous : durée max par appel, minutes max par jour, débit de demandes.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/extension/calls/[id]/transcription-token">) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  const { id } = await ctx.params;
  const call = await loadOwnedCall(auth, id);
  if (!call) return NOT_FOUND();
  if (call.status !== "live") return apiError(409, "call_closed", "Cet appel est terminé.");

  let body: unknown;
  try {
    body = await readJson(request, 1024);
  } catch {
    return BAD_REQUEST();
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return BAD_REQUEST();

  if (call.transcription_mode !== "openai" || !realTranscriptionConfigured()) {
    const grant: TranscriptionGrant = { mode: "demo", reason: realTranscriptionConfigured() ? "forced" : "not_configured" };
    return apiJson(grant);
  }

  // Reconnexions comprises : 2 sources, quelques renouvellements par heure.
  if (!(await rateLimit(`ext-transcription:${call.id}`, 40, 3600))) return RATE_LIMITED();

  const elapsedMin = (Date.now() - new Date(call.started_at).getTime()) / 60_000;
  if (elapsedMin >= serverEnv.maxSessionMinutes) {
    return apiError(429, "session_limit", `La transcription est limitée à ${serverEnv.maxSessionMinutes} minutes par appel pendant la bêta.`);
  }

  const admin = createAdminClient();
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data: recent } = await admin
    .from("calls")
    .select("started_at, ended_at, duration_seconds, status")
    .eq("workspace_id", auth.workspaceId)
    .eq("transcription_mode", "openai")
    .gte("started_at", since);
  const usedMinutes = (recent ?? []).reduce((sum, c) => {
    const seconds = c.status === "live" ? (Date.now() - new Date(c.started_at).getTime()) / 1000 : (c.duration_seconds ?? 0);
    return sum + seconds / 60;
  }, 0);
  if (usedMinutes >= serverEnv.maxDailyMinutes) {
    return apiError(429, "daily_limit", "Tu as atteint la limite quotidienne de transcription de la bêta. Elle se réinitialise sous 24 h.");
  }

  const maxSessionSeconds = Math.max(0, Math.floor((serverEnv.maxSessionMinutes - elapsedMin) * 60));
  try {
    let grant: TranscriptionGrant | null = null;
    if (serverEnv.transcriptionProvider === "elevenlabs") {
      try {
        const token = await createScribeToken(maxSessionSeconds);
        grant = { mode: "openai", provider: "elevenlabs", clientSecret: token.value, expiresAt: token.expiresAt, model: token.model, language: token.language, maxSessionSeconds };
      } catch (e) {
        // ElevenLabs refuse (clé invalide, quota…) : on bascule sur OpenAI pour ne pas bloquer l'appel.
        logError("ext-transcription-token", e);
        if (!openaiConfigured()) throw e;
      }
    }
    if (!grant) {
      const secret = await createTranscriptionClientSecret(parsed.data.source);
      grant = {
        mode: "openai",
        provider: "openai",
        clientSecret: secret.value,
        expiresAt: secret.expiresAt,
        model: secret.model,
        language: secret.language,
        maxSessionSeconds,
        clientCommit: secret.clientCommit,
      };
    }
    await admin.from("ai_usage").insert({ user_id: auth.userId, call_id: call.id, kind: "transcription_session", quantity: 600 });
    return apiJson(grant);
  } catch (e) {
    logError("ext-transcription-token", e);
    return apiError(502, "provider_unavailable", "Le service de transcription est momentanément indisponible.");
  }
}
