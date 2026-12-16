import type { AudioSource, TranscriptionGrant, TranscriptionStatus } from "@swaycall/shared";
import { EnergyVad } from "./vad";

/**
 * Transcription en direct par WebSocket : ElevenLabs Scribe (par défaut) ou OpenAI Realtime (repli).
 * Le fournisseur est choisi par le serveur dans chaque accès délivré.
 * - Authentification par clé ÉPHÉMÈRE délivrée par le backend (jamais de clé permanente ici).
 * - Reconnexion automatique avec un nouvel accès à chaque tentative.
 * - Interchangeable : le reste de l'extension ne connaît que pushAudio / close et les callbacks.
 */
export interface RealtimeCallbacks {
  requestGrant(): Promise<{ ok: true; grant: TranscriptionGrant } | { ok: false; code: string; message: string }>;
  onText(itemId: string, text: string, final: boolean): void;
  onStatus(status: TranscriptionStatus, detail?: string): void;
  /** La personne est probablement en train de finir sa phrase (prédiction de fin de tour). */
  onTurnHint?(): void;
}

const ELEVENLABS_WS = "wss://api.elevenlabs.io/v1/speech-to-text/realtime";
/** Erreurs ElevenLabs qui imposent un nouvel accès (et donc une reconnexion). */
const ELEVENLABS_RECONNECT = new Set(["session_time_limit_exceeded", "auth_error", "resource_exhausted", "queue_overflow", "transcriber_error", "error"]);

const MAX_RETRIES = 6;
const toBase64 = (buf: ArrayBuffer) => {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};

export class OpenAIRealtimeStream {
  private ws: WebSocket | null = null;
  private closed = false;
  private retries = 0;
  private texts = new Map<string, string>();
  private clientCommit = false;
  private vad = new EnergyVad();
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private appendedSinceCommit = false;
  private provider: "openai" | "elevenlabs" = "openai";
  private segment = 0;

  constructor(
    readonly source: AudioSource,
    private readonly cb: RealtimeCallbacks,
  ) {}

  async open() {
    this.cb.onStatus("connecting");
    await this.connect();
  }

  private async connect() {
    if (this.closed) return;
    const r = await this.cb.requestGrant();
    if (!r.ok) {
      const fatal = ["session_limit", "daily_limit", "no_call", "call_closed", "signed_out"].includes(r.code);
      this.cb.onStatus("error", r.message);
      if (!fatal) this.scheduleReconnect();
      else this.closed = true;
      return;
    }
    if (r.grant.mode !== "openai") {
      this.cb.onStatus("error", "Transcription réelle indisponible.");
      this.closed = true;
      return;
    }
    const grant = r.grant;
    this.clientCommit = Boolean(grant.clientCommit);
    if (this.stopTimer) clearTimeout(this.stopTimer);
    if (grant.maxSessionSeconds > 0) {
      this.stopTimer = setTimeout(() => {
        this.cb.onStatus("stopped", "Durée maximale de transcription atteinte pour cet appel.");
        this.close();
      }, grant.maxSessionSeconds * 1000);
    }
    this.provider = grant.provider ?? "openai";
    let ws: WebSocket;
    if (this.provider === "elevenlabs") {
      this.clientCommit = false;
      const url = new URL(ELEVENLABS_WS);
      url.searchParams.set("model_id", grant.model);
      url.searchParams.set("token", grant.clientSecret);
      url.searchParams.set("audio_format", "pcm_24000");
      url.searchParams.set("language_code", grant.language);
      if (grant.model === "scribe_v3_live") {
        // Fin de tour prédite d'après le sens de la phrase, avec un signal anticipé pour préparer la suggestion.
        url.searchParams.set("commit_strategy", "turn_prediction");
        url.searchParams.set("end_of_turn_threshold", "0.8");
        url.searchParams.set("eager_end_of_turn_threshold", "0.5");
      } else {
        url.searchParams.set("commit_strategy", "vad");
        url.searchParams.set("vad_silence_threshold_secs", "0.4");
      }
      ws = new WebSocket(url.toString());
    } else {
      ws = new WebSocket("wss://api.openai.com/v1/realtime?intent=transcription", ["realtime", `openai-insecure-api-key.${grant.clientSecret}`]);
    }
    this.ws = ws;
    ws.onopen = () => {
      this.retries = 0;
      this.cb.onStatus("live");
    };
    ws.onmessage = (ev) => this.onEvent(ev.data);
    ws.onerror = () => undefined;
    ws.onclose = () => {
      if (this.ws === ws) this.ws = null;
      if (!this.closed) this.scheduleReconnect();
    };
  }

  private scheduleReconnect() {
    if (this.closed) return;
    if (this.retries >= MAX_RETRIES) {
      this.cb.onStatus("error", "La transcription s'est interrompue. Arrête puis relance le copilote.");
      return;
    }
    const delay = Math.min(15000, 1000 * 2 ** this.retries++);
    this.cb.onStatus("reconnecting");
    setTimeout(() => void this.connect(), delay);
  }

  private onEvent(raw: unknown) {
    if (typeof raw !== "string") return;
    if (this.provider === "elevenlabs") return this.onElevenLabsEvent(raw);
    let ev: { type?: string; item_id?: string; delta?: string; transcript?: string; error?: { message?: string } };
    try {
      ev = JSON.parse(raw);
    } catch {
      return;
    }
    switch (ev.type) {
      case "conversation.item.input_audio_transcription.delta": {
        if (!ev.item_id || !ev.delta) return;
        const text = (this.texts.get(ev.item_id) ?? "") + ev.delta;
        this.texts.set(ev.item_id, text);
        this.cb.onText(ev.item_id, text, false);
        break;
      }
      case "conversation.item.input_audio_transcription.completed": {
        if (!ev.item_id) return;
        const text = ev.transcript ?? this.texts.get(ev.item_id) ?? "";
        this.texts.delete(ev.item_id);
        this.cb.onText(ev.item_id, text, true);
        break;
      }
      case "error":
        // Les erreurs (ex. tampon vide lors d'une validation) ne coupent pas la session.
        break;
    }
  }

  private onElevenLabsEvent(raw: string) {
    let ev: { message_type?: string; text?: string; error?: string };
    try {
      ev = JSON.parse(raw);
    } catch {
      return;
    }
    const itemId = `el${this.segment}`;
    switch (ev.message_type) {
      case "partial_transcript":
        if (ev.text) this.cb.onText(itemId, ev.text, false);
        break;
      case "committed_transcript":
        this.segment++;
        if (ev.text?.trim()) this.cb.onText(itemId, ev.text, true);
        break;
      case "eager_end_of_turn":
        this.cb.onTurnHint?.();
        break;
      default:
        // Session expirée ou refusée : on ferme, la reconnexion demandera un nouvel accès.
        if (ev.message_type && ELEVENLABS_RECONNECT.has(ev.message_type)) this.ws?.close();
    }
  }

  /** Trame PCM16 mono 24 kHz de 100 ms. */
  pushAudio(pcm: ArrayBuffer, rms: number) {
    const ws = this.ws;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    if (this.provider === "elevenlabs") {
      // Le silence est envoyé aussi : le serveur s'en sert pour détecter la fin des phrases.
      ws.send(JSON.stringify({ message_type: "input_audio_chunk", audio_base_64: toBase64(pcm), commit: false, sample_rate: 24000 }));
      return;
    }
    if (this.clientCommit) {
      const ended = this.vad.push(rms, 100);
      // On n'envoie pas de longs silences : moins de coût, pas de transcription parasite.
      if (this.vad.idle && !ended) return;
      ws.send(JSON.stringify({ type: "input_audio_buffer.append", audio: toBase64(pcm) }));
      this.appendedSinceCommit = true;
      if (ended && this.appendedSinceCommit) {
        ws.send(JSON.stringify({ type: "input_audio_buffer.commit" }));
        this.appendedSinceCommit = false;
      }
      return;
    }
    ws.send(JSON.stringify({ type: "input_audio_buffer.append", audio: toBase64(pcm) }));
  }

  close() {
    this.closed = true;
    if (this.stopTimer) clearTimeout(this.stopTimer);
    try {
      if (this.provider === "elevenlabs" && this.ws?.readyState === WebSocket.OPEN) {
        // Valide la dernière phrase en cours avant de fermer.
        this.ws.send(JSON.stringify({ message_type: "input_audio_chunk", audio_base_64: "", commit: true, sample_rate: 24000 }));
      } else if (this.clientCommit && this.appendedSinceCommit && this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: "input_audio_buffer.commit" }));
      }
      this.ws?.close();
    } catch {
      /* ignore */
    }
    this.ws = null;
  }
}
