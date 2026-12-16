import "server-only";
import { serverEnv } from "@/lib/server/env";

// Surcharge possible pour un serveur de test local.
const ELEVENLABS_URL = process.env.ELEVENLABS_BASE_URL ?? "https://api.elevenlabs.io";

/**
 * Jeton à usage unique ElevenLabs pour une session de transcription en direct (Scribe).
 * La clé permanente reste sur le serveur ; le jeton expire au bout de 15 minutes et ne sert qu'une fois.
 */
export async function createScribeToken(maxSessionSeconds: number) {
  const url = new URL(`${ELEVENLABS_URL}/v1/single-use-token/realtime_scribe`);
  if (maxSessionSeconds > 0) url.searchParams.set("max_session_duration_seconds", String(Math.floor(maxSessionSeconds)));
  const res = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": serverEnv.elevenlabsApiKey },
    signal: AbortSignal.timeout(10_000),
  });
  // On ne renvoie jamais le corps d'erreur au client (peut contenir des détails de compte).
  if (!res.ok) throw new Error(`elevenlabs_token_${res.status}`);
  const data = (await res.json()) as { token?: string };
  if (!data.token) throw new Error("elevenlabs_token_empty");
  return {
    value: data.token,
    expiresAt: Math.floor(Date.now() / 1000) + 15 * 60,
    model: serverEnv.elevenlabsModel,
    language: serverEnv.transcriptionLanguage,
  };
}
