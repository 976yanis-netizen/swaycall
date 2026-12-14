import type { AudioSource } from "@swaycall/shared";
import type { GrantResponse, RuntimeMessage } from "@/lib/messages";
import { OpenAIRealtimeStream } from "@/lib/openai-realtime";

/**
 * Document hors écran : capture audio et transcription.
 * - Deux sources distinctes : le micro (toi) et l'audio de l'onglet Meet (le prospect).
 * - L'audio de l'onglet est réinjecté vers les haut-parleurs : tu continues d'entendre l'appel.
 * - Aucun audio brut n'est stocké : les trames partent uniquement vers le service de transcription.
 */
const send = (msg: RuntimeMessage) => chrome.runtime.sendMessage(msg).catch(() => undefined);

interface Pipeline {
  stream: MediaStream;
  ctx: AudioContext;
  node: AudioWorkletNode;
  transcriber: OpenAIRealtimeStream;
}

let playback: AudioContext | null = null;
const pipelines: Pipeline[] = [];
let keepalive: ReturnType<typeof setInterval> | null = null;
let startedAt = 0;

async function buildPipeline(stream: MediaStream, source: AudioSource): Promise<Pipeline> {
  // L'AudioContext à 24 kHz rééchantillonne lui-même le flux d'entrée.
  const ctx = new AudioContext({ sampleRate: 24000 });
  await ctx.audioWorklet.addModule(chrome.runtime.getURL("/pcm-worklet.js"));
  const input = ctx.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(ctx, "pcm-worklet", { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2 });
  input.connect(node);

  const firstOffsets = new Map<string, number>();
  const transcriber = new OpenAIRealtimeStream(source, {
    requestGrant: () => chrome.runtime.sendMessage({ type: "offscreen/grant", source } satisfies RuntimeMessage) as Promise<GrantResponse>,
    onText: (itemId, text, final) => {
      if (!firstOffsets.has(itemId)) firstOffsets.set(itemId, Math.max(0, Date.now() - startedAt - 1500));
      const offsetMs = firstOffsets.get(itemId)!;
      if (final) firstOffsets.delete(itemId);
      void send({ type: "offscreen/transcript", source, itemId, text, final, offsetMs });
    },
    onStatus: (status, detail) => void send({ type: "offscreen/status", source, status, detail }),
  });
  node.port.onmessage = (e: MessageEvent<{ pcm: ArrayBuffer; rms: number }>) => transcriber.pushAudio(e.data.pcm, e.data.rms);
  void transcriber.open();
  return { stream, ctx, node, transcriber };
}

async function start(streamId: string, at: number) {
  await stop();
  startedAt = at;
  keepalive = setInterval(() => void send({ type: "offscreen/keepalive" }), 20_000);

  // 1) Audio de l'onglet Meet (prospect)
  try {
    const tabStream = await navigator.mediaDevices.getUserMedia({
      audio: { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: streamId } } as unknown as MediaTrackConstraints,
      video: false,
    });
    // Sans cette réinjection, l'utilisateur n'entendrait plus son interlocuteur.
    playback = new AudioContext();
    playback.createMediaStreamSource(tabStream).connect(playback.destination);
    tabStream.getAudioTracks()[0]?.addEventListener("ended", () => void send({ type: "offscreen/capture", source: "tab", state: "error", detail: "La capture de l'onglet s'est arrêtée." }));
    pipelines.push(await buildPipeline(tabStream, "prospect"));
    void send({ type: "offscreen/capture", source: "tab", state: "on" });
  } catch (e) {
    void send({ type: "offscreen/capture", source: "tab", state: "error", detail: "Impossible de capter l'audio de l'onglet." });
    console.warn("[swaycall] tab capture", e);
  }

  // 2) Micro (toi). Une permission accordée une fois via la page dédiée de l'extension est requise.
  try {
    const mic = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      video: false,
    });
    mic.getAudioTracks()[0]?.addEventListener("ended", () => void send({ type: "offscreen/capture", source: "mic", state: "error", detail: "Le micro a été déconnecté." }));
    pipelines.push(await buildPipeline(mic, "user"));
    void send({ type: "offscreen/capture", source: "mic", state: "on" });
  } catch (e) {
    const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
    void send({ type: "offscreen/capture", source: "mic", state: denied ? "denied" : "error", detail: denied ? undefined : "Micro introuvable." });
  }
}

async function stop() {
  if (keepalive) clearInterval(keepalive);
  keepalive = null;
  for (const p of pipelines.splice(0)) {
    p.transcriber.close();
    p.node.port.onmessage = null;
    p.stream.getTracks().forEach((t) => t.stop());
    await p.ctx.close().catch(() => undefined);
  }
  await playback?.close().catch(() => undefined);
  playback = null;
}

chrome.runtime.onMessage.addListener((msg: RuntimeMessage & { target?: string }, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || msg.target !== "offscreen") return false;
  if (msg.type === "offscreen/start") {
    void start(msg.streamId, msg.startedAt).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === "offscreen/stop") {
    void stop().then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});
