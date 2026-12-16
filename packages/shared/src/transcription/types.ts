/**
 * Contrats du module de transcription.
 * La capture audio produit des trames PCM ; un fournisseur (OpenAI, démo, autre)
 * les transforme en segments. Le reste de l'extension ne dépend que de ces types.
 */

export type AudioSource = "user" | "prospect";

export interface TranscriptSegment {
  /** Identifiant stable côté client, utilisé pour l'idempotence de la sauvegarde. */
  clientId: string;
  source: AudioSource;
  text: string;
  /** Millisecondes depuis le début de l'appel. */
  offsetMs: number;
  final: boolean;
}

export type TranscriptionStatus = "idle" | "connecting" | "live" | "reconnecting" | "paused" | "error" | "stopped";

export interface TranscriptionEvents {
  onPartial(segment: TranscriptSegment): void;
  onFinal(segment: TranscriptSegment): void;
  onStatus(status: TranscriptionStatus, detail?: string): void;
}

/** Un flux de transcription pour une source audio. */
export interface TranscriptionStream {
  /** Trame PCM16 mono 24 kHz. */
  pushAudio(pcm16: ArrayBuffer): void;
  close(): void;
}

export interface TranscriptionProvider {
  readonly id: "openai" | "demo";
  open(source: AudioSource, events: TranscriptionEvents): Promise<TranscriptionStream>;
}

/** Réponse du backend lorsqu'on demande un accès de transcription. */
export type TranscriptionGrant =
  | {
      /** "openai" = transcription réelle (valeur historique), quel que soit le fournisseur. */
      mode: "openai";
      /** Fournisseur à joindre. Absent = OpenAI (anciennes versions du serveur). */
      provider?: "openai" | "elevenlabs";
      /** Clé éphémère du fournisseur (OpenAI ek_..., jeton à usage unique ElevenLabs), jamais une clé permanente. */
      clientSecret: string;
      expiresAt: number;
      model: string;
      language: string;
      /** Durée maximale autorisée pour cette session, en secondes. */
      maxSessionSeconds: number;
      /** true : pas de détection de tour côté serveur, le client valide chaque tour (VAD locale). */
      clientCommit?: boolean;
    }
  | { mode: "demo"; reason: "not_configured" | "forced" };
