import {
  CONSENT_NOTICE_VERSION,
  DEMO_SCRIPT,
  DemoSuggestionEngine,
  detectCue,
  type ExtensionContextPayload,
  type ExtensionMe,
  type StartCallResponse,
  type Suggestion,
  type TranscriptionGrant,
  type TranscriptSegment,
} from "@swaycall/shared";
import { api, ApiError, exchangeCode } from "@/lib/api";
import { APP_URL, EXTENSION_VERSION, UPLOAD_BATCH, UPLOAD_INTERVAL_MS } from "@/lib/config";
import type { GrantResponse, RuntimeMessage, UiCommand, UiEvent } from "@/lib/messages";
import { challengeFor, randomString } from "@/lib/pkce";
import { platformFor } from "@/lib/platforms";
import { clearTokens, readRefresh } from "@/lib/secure-store";
import { closeEnough, isFiller, sameLine, wasSaid, words } from "@/lib/thread-rules";
import { initialState, type AppState, type CallState, type OverlayView, type StartOptions, type UiSegment } from "@/lib/state";

/**
 * Service worker : source de vérité de la session.
 * - Les interfaces (overlay Meet, panneau latéral, popup) ne font qu'afficher l'état diffusé ici :
 *   passer de l'une à l'autre ne relance jamais l'appel.
 * - La capture audio et la transcription vivent dans le document hors écran (offscreen),
 *   qui survit à la fermeture du popup.
 * - Un instantané de l'appel est gardé dans chrome.storage.session pour survivre à un
 *   redémarrage du service worker.
 */
export default defineBackground(() => {
  let state: AppState = structuredClone(initialState);
  const ports = new Set<chrome.runtime.Port>();
  const demoEngine = { current: new DemoSuggestionEngine() };
  /** Dernier affichage visible de l'overlay, rétabli par le raccourci afficher / masquer. */
  let lastVisibleView: Exclude<OverlayView, "hidden"> = "open";
  // Chaque envoi garde l'identifiant de son appel : un reste ne part jamais dans l'appel suivant.
  const pendingSegments: { callId: string; clientId: string; source: "user" | "prospect"; text: string; offsetMs: number }[] = [];
  const pendingSuggestions: (Suggestion & { callId: string })[] = [];
  let uploadTimer: ReturnType<typeof setInterval> | null = null;
  let demoTimers: ReturnType<typeof setTimeout>[] = [];
  let openaiSuggestBusy = false;
  /** Dernière phrase du prospect arrivée pendant qu'une demande était en cours : traitée juste après. */
  let queuedLatest: TranscriptSegment | null = null;
  /** Échecs consécutifs du moteur : on suspend les demandes facultatives le temps qu'il se rétablisse. */
  let engineFailures = 0;
  let engineCoolUntil = 0;
  // Suggestion « Aide » préparée à l'avance pendant les pauses, pour l'afficher sans attente.
  let helpCache: { suggestion: Suggestion; at: number } | null = null;
  let helpPrefetchTimer: ReturnType<typeof setTimeout> | null = null;
  let helpPrefetchBusy = false;
  let lastHelpPrefetchAt = 0;
  // Mémoire de l'appel depuis le début (résumé structuré tenu par le serveur, gardé ici pendant l'appel).
  let callMemory = "";
  const finalLog: { source: "user" | "prospect"; text: string }[] = [];
  let memoryCursor = 0;
  let memoryBusy = false;
  let lastMemoryAt = 0;
  // Suggestion préparée pendant que le prospect parle encore (anticipation).
  let speculation: { itemId: string; text: string; at: number; promise: Promise<Suggestion[] | null> } | null = null;
  let speculationBusy = false;

  // ---------------------------------------------------------------------------------------
  // Diffusion de l'état
  // ---------------------------------------------------------------------------------------
  let persistTimer: ReturnType<typeof setTimeout> | null = null;
  function setState(patch: Partial<AppState> | ((s: AppState) => AppState)) {
    state = typeof patch === "function" ? patch(state) : { ...state, ...patch };
    const msg: UiEvent = { type: "state", state };
    for (const port of ports) {
      try {
        port.postMessage(msg);
      } catch {
        ports.delete(port);
      }
    }
    persistTimer ??= setTimeout(() => {
      persistTimer = null;
      void chrome.storage.session.set({
        snapshot: { call: state.call, segments: state.segments.slice(-80), suggestions: state.suggestions.filter((x, i, all) => x.pinned || i >= all.length - 30), ui: state.ui, memory: callMemory },
      });
    }, 500);
  }
  const patchCall = (patch: Partial<CallState>) => setState((s) => (s.call ? { ...s, call: { ...s.call, ...patch } } : s));
  function toast(message: string) {
    for (const port of ports) port.postMessage({ type: "toast", message } satisfies UiEvent);
  }

  // ---------------------------------------------------------------------------------------
  // Authentification et contexte
  // ---------------------------------------------------------------------------------------
  async function loadAccount() {
    try {
      if (!(await readRefresh())) {
        setState({ auth: { status: "signed_out", pairing: false, error: null }, context: null });
        return;
      }
      const me = await api<ExtensionMe>("/api/extension/me");
      setState({
        auth: {
          status: "signed_in",
          firstName: me.user.firstName,
          email: me.user.email,
          workspaceName: me.workspace.name,
          transcription: me.features.transcription,
        },
      });
      await loadContext();
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.code === "signed_out")) {
        setState({ auth: { status: "signed_out", pairing: false, error: null }, context: null });
      } else if (state.auth.status === "loading") {
        // Réseau indisponible : on garde la session, on réessaiera.
        setState({ auth: { status: "signed_out", pairing: false, error: e instanceof Error ? e.message : "Erreur réseau." } });
      }
    }
  }

  async function loadContext() {
    try {
      setState({ context: await api<ExtensionContextPayload>("/api/extension/context") });
    } catch {
      /* contexte facultatif */
    }
  }

  async function startPairing() {
    const verifier = randomString(48);
    const pairState = randomString(16);
    await chrome.storage.session.set({ pairing: { verifier, state: pairState, at: Date.now() } });
    const challenge = await challengeFor(verifier);
    const url = new URL(`${APP_URL}/extension/connecter`);
    url.searchParams.set("challenge", challenge);
    url.searchParams.set("state", pairState);
    url.searchParams.set("ext", chrome.runtime.id);
    setState({ auth: { status: "signed_out", pairing: true, error: null } });
    await chrome.tabs.create({ url: url.toString() });
  }

  async function completePairing(code: string, receivedState: string): Promise<{ ok: boolean; message?: string }> {
    const { pairing } = (await chrome.storage.session.get("pairing")) as { pairing?: { verifier: string; state: string; at: number } };
    if (!pairing || pairing.state !== receivedState || Date.now() - pairing.at > 10 * 60_000) {
      return { ok: false, message: "Cette demande d'association a expiré. Relance la connexion depuis l'extension." };
    }
    try {
      await exchangeCode(code, pairing.verifier);
      await chrome.storage.session.remove("pairing");
      await loadAccount();
      return { ok: true };
    } catch (e) {
      setState({ auth: { status: "signed_out", pairing: false, error: "L'association a échoué." } });
      return { ok: false, message: e instanceof Error ? e.message : "L'association a échoué." };
    }
  }

  async function signOut() {
    if (state.call && state.call.phase === "live") await stopCall("interrupted");
    try {
      await api("/api/extension/revoke", { method: "POST", body: {} });
    } catch {
      /* révocation côté serveur au mieux */
    }
    await clearTokens();
    setState({ auth: { status: "signed_out", pairing: false, error: null }, context: null });
  }

  // ---------------------------------------------------------------------------------------
  // Document hors écran (capture audio + transcription)
  // ---------------------------------------------------------------------------------------
  const OFFSCREEN_URL = chrome.runtime.getURL("/offscreen.html");
  async function ensureOffscreen() {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
      documentUrls: [OFFSCREEN_URL],
    });
    if (contexts.length > 0) return;
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_URL,
      reasons: [chrome.offscreen.Reason.USER_MEDIA, chrome.offscreen.Reason.AUDIO_PLAYBACK],
      justification: "Capter le micro et l'audio de l'onglet de réunion, et continuer à faire entendre l'appel.",
    });
  }
  async function closeOffscreen() {
    try {
      await chrome.offscreen.closeDocument();
    } catch {
      /* déjà fermé */
    }
  }

  // ---------------------------------------------------------------------------------------
  // Démarrage et fin d'appel
  // ---------------------------------------------------------------------------------------
  async function startCall(options: StartOptions) {
    if (state.call && (state.call.phase === "live" || state.call.phase === "starting")) {
      toast("Un appel est déjà en cours.");
      return;
    }
    if (state.auth.status !== "signed_in") {
      toast("Connecte d'abord l'extension à ton compte SwayCall.");
      return;
    }
    if (options.consentAcknowledged !== true) return;
    const tab = await chrome.tabs.get(options.tabId).catch(() => null);
    const platform = platformFor(tab?.url);
    if (!tab || !platform?.supported || !platform.isInMeeting(tab.url ?? "")) {
      toast("Ouvre une réunion Google Meet pour démarrer le copilote.");
      return;
    }

    // En mode réel, on obtient l'accès à l'audio de l'onglet AVANT de créer l'appel :
    // si Chrome le refuse, rien n'est enregistré.
    const wantsLive = options.mode === "live" && state.auth.transcription === "openai";
    let streamId: string | null = null;
    if (wantsLive) {
      try {
        streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: options.tabId });
      } catch (e) {
        const msg = String(e instanceof Error ? e.message : e);
        toast(
          /invoked|activeTab|permission/i.test(msg)
            ? "Chrome demande un clic sur l'icône SwayCall (ou Alt+Maj+S) pour autoriser la capture de cet onglet. Démarre depuis là."
            : "Impossible d'accéder à l'audio de l'onglet. Vérifie qu'aucune autre capture n'est en cours.",
        );
        return;
      }
    }

    demoEngine.current = new DemoSuggestionEngine();
    resetEngine();
    // Vue par défaut d'un appel : le prompteur en haut de la réunion. Le panneau latéral reste
    // facultatif (mode « complet ») ; s'il est déjà ouvert, il le reste.
    lastVisibleView = "prompter";
    setState((s) => ({ ...s, ui: { ...s.ui, overlay: "prompter" } }));
    const prep = state.context?.preparations.find((p) => p.id === options.preparationId);
    setState({
      segments: [],
      suggestions: [],
      call: {
        id: "",
        title: prep?.title ?? "Nouvel appel",
        tabId: options.tabId,
        startedAt: Date.now(),
        phase: "starting",
        transcription: wantsLive ? "openai" : "demo",
        suggestions: "demo",
        capture: { mic: "off", tab: "off" },
        transcriptionStatus: { user: "idle", prospect: "idle" },
        notice: null,
        error: null,
        paused: false,
        copilotName: state.context?.copilots.find((c) => c.id === (options.copilotProfileId ?? prep?.copilot_profile_id))?.name ?? state.context?.copilots.find((c) => c.is_default)?.name ?? null,
        offerName: state.context?.offers.find((o) => o.id === (options.offerId ?? prep?.offer_id))?.name ?? null,
      },
    });

    let created: StartCallResponse;
    try {
      created = await api<StartCallResponse>("/api/extension/calls", {
        body: {
          platform: "google_meet",
          mode: wantsLive ? "live" : "demo",
          preparationId: options.preparationId,
          copilotProfileId: options.copilotProfileId,
          offerId: options.offerId,
          prospectName: options.prospectName,
          consentAcknowledged: true,
          consentNoticeVersion: CONSENT_NOTICE_VERSION,
        },
      });
    } catch (e) {
      patchCall({ phase: "error", error: e instanceof Error ? e.message : "Impossible de démarrer l'appel." });
      return;
    }

    const startedAt = Date.now();
    patchCall({
      id: created.callId,
      phase: "live",
      startedAt,
      transcription: created.transcription,
      suggestions: created.suggestions,
      // Le mode démonstration est signalé par l'indicateur d'état (avec son infobulle), pas par un message.
      notice: null,
    });
    startUploader();

    if (created.transcription === "openai" && streamId) {
      patchCall({ capture: { mic: "starting", tab: "starting" }, transcriptionStatus: { user: "connecting", prospect: "connecting" } });
      try {
        await ensureOffscreen();
        await chrome.runtime.sendMessage({ type: "offscreen/start", target: "offscreen", streamId, startedAt } satisfies RuntimeMessage);
      } catch {
        patchCall({ error: "La capture audio n'a pas pu démarrer.", capture: { mic: "error", tab: "error" } });
      }
    } else {
      runDemoScript(startedAt);
    }
  }

  function runDemoScript(startedAt: number) {
    let at = 0;
    DEMO_SCRIPT.forEach((line, i) => {
      at += line.delayMs;
      const words = line.text.split(" ");
      const id = `demo-${i}`;
      // Un résultat partiel puis le résultat final, comme une vraie transcription.
      demoTimers.push(
        setTimeout(() => onTranscript({ source: line.source, itemId: id, text: words.slice(0, Math.ceil(words.length / 2)).join(" "), final: false, offsetMs: Date.now() - startedAt }), at),
        setTimeout(() => onTranscript({ source: line.source, itemId: id, text: line.text, final: true, offsetMs: Date.now() - startedAt }), at + 1100),
      );
    });
  }

  async function stopCall(status: "completed" | "interrupted" | "failed" = "completed") {
    const call = state.call;
    if (!call || (call.phase !== "live" && call.phase !== "starting")) return;
    patchCall({ phase: "ending" });
    demoTimers.forEach(clearTimeout);
    demoTimers = [];
    try {
      await chrome.runtime.sendMessage({ type: "offscreen/stop", target: "offscreen" } satisfies RuntimeMessage);
    } catch {
      /* pas de document hors écran (mode démo) */
    }
    await closeOffscreen();
    stopUploader();
    if (call.id) {
      const end: OpenCall = { id: call.id, startedAt: call.startedAt, lastAt: Date.now(), status };
      await saveOpenCall(end);
      // Première tentative tout de suite ; les suivantes se font en arrière-plan, sans retenir l'interface.
      if (!(await tryClose(end))) void retryClose(end);
    }
    patchCall({
      phase: "ended",
      endedAt: Date.now(),
      capture: { mic: "off", tab: "off" },
      transcriptionStatus: { user: "stopped", prospect: "stopped" },
    });
  }

  // ---------------------------------------------------------------------------------------
  // Clôture fiable : l'appel ouvert est noté sur l'appareil jusqu'à confirmation du serveur
  // ---------------------------------------------------------------------------------------
  interface OpenCall {
    id: string;
    startedAt: number;
    /** Dernier signe de vie : sert de fin si Chrome a été fermé pendant l'appel. */
    lastAt: number;
    status: "live" | "completed" | "interrupted" | "failed";
  }
  const OPEN_CALLS_KEY = "openCalls";
  let openCallsLock: Promise<unknown> = Promise.resolve();
  const readOpenCalls = async () => ((await chrome.storage.local.get(OPEN_CALLS_KEY)) as { openCalls?: Record<string, OpenCall> }).openCalls ?? {};
  /** Lecture puis écriture en file : deux mises à jour simultanées ne s'écrasent pas. */
  function updateOpenCalls(change: (all: Record<string, OpenCall>) => void): Promise<void> {
    const next = openCallsLock.then(async () => {
      const all = await readOpenCalls();
      change(all);
      await chrome.storage.local.set({ [OPEN_CALLS_KEY]: all });
    });
    openCallsLock = next.catch(() => undefined);
    return next.catch(() => undefined);
  }
  const saveOpenCall = (c: OpenCall) => updateOpenCalls((all) => void (all[c.id] = c));
  const forgetOpenCall = (id: string) => updateOpenCalls((all) => void delete all[id]);

  /** Envoie ce qui reste puis clôt l'appel. false si le serveur n'a pas confirmé. */
  async function tryClose(c: OpenCall, last = false): Promise<boolean> {
    const flushed = await flushUploads(true);
    if (!flushed && !last) return false;
    try {
      await api(`/api/extension/calls/${c.id}/end`, {
        body: { status: c.status === "live" ? "interrupted" : c.status, durationSeconds: Math.max(0, Math.round((c.lastAt - c.startedAt) / 1000)) },
      });
    } catch (e) {
      // Appel supprimé ou refusé : réessayer ne servirait à rien.
      if (!(e instanceof ApiError && isRejected(e))) return false;
    }
    await forgetOpenCall(c.id);
    return true;
  }
  async function retryClose(c: OpenCall) {
    const delays = [2_000, 5_000, 10_000, 20_000];
    for (const [i, ms] of delays.entries()) {
      await new Promise((r) => setTimeout(r, ms));
      if (await tryClose(c, i === delays.length - 1)) return;
    }
    // Toujours rien : la clôture reprendra au prochain démarrage de l'extension.
  }

  // ---------------------------------------------------------------------------------------
  // Transcription -> suggestions -> sauvegarde
  // ---------------------------------------------------------------------------------------
  function onTranscript(t: { source: "user" | "prospect"; itemId: string; text: string; final: boolean; offsetMs: number }) {
    const call = state.call;
    if (!call || call.phase !== "live" || call.paused) return;
    const text = t.text.trim();
    if (!text) return;
    const seg: UiSegment = { id: `${t.source}:${t.itemId}`, source: t.source, text, offsetMs: t.offsetMs, final: t.final };
    setState((s) => {
      const idx = s.segments.findIndex((x) => x.id === seg.id);
      const segments = idx >= 0 ? s.segments.map((x, i) => (i === idx ? { ...seg, offsetMs: x.offsetMs } : x)) : [...s.segments, seg];
      return { ...s, segments: segments.slice(-300) };
    });
    if (seg.source === "prospect") showCue(seg.text);
    if (!t.final) {
      if (seg.source === "prospect") maybeSpeculate(seg, false);
      return;
    }
    pendingSegments.push({ callId: call.id, clientId: seg.id, source: seg.source, text, offsetMs: seg.offsetMs });
    finalLog.push({ source: seg.source, text });
    void runSuggestions({ clientId: seg.id, source: seg.source, text, offsetMs: seg.offsetMs, final: true });
    scheduleHelpPrefetch();
    maybeUpdateMemory();
  }

  function resetEngine() {
    callMemory = "";
    finalLog.length = 0;
    memoryCursor = 0;
    lastMemoryAt = Date.now();
    speculation = null;
    helpCache = null;
    queuedLatest = null;
    engineFailures = 0;
    engineCoolUntil = 0;
    setState({ cue: null });
  }

  /** Corps commun des demandes de suggestion : derniers échanges + mémoire de tout l'appel. */
  function suggestBody(recent: { source: "user" | "prospect"; text: string; offsetMs: number }[], extra: { manual?: boolean; partial?: boolean } = {}) {
    return {
      // On garde la FIN des longues phrases : c'est ce qui vient d'être dit.
      recent: recent.slice(-RECENT).map(({ source, text, offsetMs }) => ({ source, text: text.slice(-4000), offsetMs })),
      previousTitles: state.suggestions.slice(-10).map((s) => s.title.slice(0, 200)),
      previous: state.suggestions.slice(-6).map((s) => ({ title: s.title.slice(0, 200), say: (s.say ?? "").slice(0, 300), said: Boolean(s.say && wasSaid(s.say, userTextsAfter(s.offsetMs))) })),
      memory: callMemory,
      ...extra,
    };
  }
  /** Ce que le vendeur a dit après une suggestion (les 4 phrases suivantes). */
  const userTextsAfter = (offsetMs: number) =>
    state.segments
      .filter((s) => s.source === "user" && s.final && s.offsetMs >= offsetMs)
      .slice(0, 4)
      .map((s) => s.text);
  const lastUserText = () => state.segments.findLast((s) => s.source === "user" && s.final)?.text;

  /**
   * Demande au moteur IA. `null` = échec (réseau, serveur saturé) ; liste vide = l'IA préfère se taire.
   * La distinction compte : on ne comble jamais un silence voulu par une phrase toute faite.
   */
  async function askEngine(callId: string, body: ReturnType<typeof suggestBody>): Promise<Suggestion[] | null> {
    try {
      const r = await api<{ suggestions: Suggestion[]; failed?: boolean }>(`/api/extension/calls/${callId}/suggest`, { body });
      if (!r.failed) {
        engineFailures = 0;
        return r.suggestions;
      }
    } catch {
      /* compté comme un échec */
    }
    if (++engineFailures >= 2) engineCoolUntil = Date.now() + 15_000;
    return null;
  }
  const engineCooling = () => Date.now() < engineCoolUntil;

  // ---------------------------------------------------------------------------------------
  // Repère instantané : un mot-clé reconnu s'affiche dès qu'il est prononcé
  // ---------------------------------------------------------------------------------------
  function showCue(text: string) {
    const cue = detectCue(text);
    if (!cue) return;
    const current = state.cue;
    if (current?.id === cue.id && Date.now() - current.at < 20_000) return;
    setState({ cue: { id: cue.id, label: cue.label, at: Date.now() } });
  }

  // ---------------------------------------------------------------------------------------
  // Anticipation : la suggestion est préparée pendant que le prospect parle
  // ---------------------------------------------------------------------------------------
  /**
   * Lance une suggestion sur la phrase en cours du prospect : toutes les ~1,5 s s'il a ajouté
   * au moins 3 mots (toutes les 5 s pendant une longue explication), et tout de suite quand la transcription prévoit la fin de sa phrase.
   */
  function maybeSpeculate(seg: UiSegment, endOfTurn: boolean) {
    const call = state.call;
    if (!call || call.phase !== "live" || call.paused || call.suggestions !== "openai" || speculationBusy || engineCooling()) return;
    const n = words(seg.text).length;
    if (n < 4 || isFiller(seg.text, lastUserText())) return;
    const prev = speculation?.itemId === seg.id ? speculation : null;
    if (prev) {
      const added = n - words(prev.text).length;
      if (endOfTurn ? added < 1 : added < 3 || Date.now() - prev.at < (n > 30 ? 5000 : 1500)) return;
    }
    speculationBusy = true;
    const recent = [...recentFinalSegments(), { source: seg.source, text: seg.text, offsetMs: seg.offsetMs }];
    const promise = askEngine(call.id, suggestBody(recent, { partial: true })).finally(() => {
      speculationBusy = false;
    });
    speculation = { itemId: seg.id, text: seg.text, at: Date.now(), promise };
  }

  function onTurnHint(source: "user" | "prospect") {
    if (source !== "prospect") return;
    const seg = [...state.segments].reverse().find((s) => s.source === "prospect");
    if (seg && !seg.final) maybeSpeculate(seg, true);
  }

  // ---------------------------------------------------------------------------------------
  // Mémoire de l'appel : mise à jour en arrière-plan toutes les ~8 phrases ou ~90 s (dès 4 phrases au début)
  // ---------------------------------------------------------------------------------------
  function maybeUpdateMemory() {
    const call = state.call;
    if (!call || call.phase !== "live" || call.suggestions !== "openai" || memoryBusy || engineCooling()) return;
    const fresh = finalLog.length - memoryCursor;
    if (fresh < 2 || (fresh < (callMemory ? 8 : 4) && Date.now() - lastMemoryAt < 90_000)) return;
    const end = finalLog.length;
    memoryBusy = true;
    lastMemoryAt = Date.now();
    void api<{ memory: string }>(`/api/extension/calls/${call.id}/memory`, {
      body: { memory: callMemory, segments: finalLog.slice(memoryCursor, end).slice(-60).map((x) => ({ source: x.source, text: x.text.slice(-4000) })) },
    })
      .then((r) => {
        if (state.call?.id !== call.id) return;
        callMemory = (r.memory ?? "").slice(0, 2500);
        memoryCursor = end;
      })
      .catch(() => {
        /* nouvel essai au prochain échange */
      })
      .finally(() => {
        memoryBusy = false;
      });
  }

  /** Assez large pour garder la question du vendeur même après une série de « ouais ». */
  const RECENT = 20;
  function recentFinalSegments(): TranscriptSegment[] {
    return state.segments
      .filter((s) => s.final)
      .slice(-RECENT)
      .map((s) => ({ clientId: s.id, source: s.source, text: s.text, offsetMs: s.offsetMs, final: true }));
  }

  /** Après chaque phrase terminée, prépare la prochaine réponse au bouton « Aide » (au plus une fois toutes les 25 s). */
  function scheduleHelpPrefetch(delayMs = 1500) {
    if (state.call?.suggestions !== "openai") return;
    if (helpPrefetchTimer) clearTimeout(helpPrefetchTimer);
    helpPrefetchTimer = setTimeout(() => {
      helpPrefetchTimer = null;
      const wait = lastHelpPrefetchAt + 25_000 - Date.now();
      if (wait > 0) return scheduleHelpPrefetch(wait);
      void prefetchHelp();
    }, delayMs);
  }

  async function prefetchHelp() {
    const call = state.call;
    if (!call || call.phase !== "live" || call.paused || call.suggestions !== "openai" || helpPrefetchBusy || engineCooling()) return;
    const recent = recentFinalSegments();
    if (recent.length === 0) return;
    helpPrefetchBusy = true;
    lastHelpPrefetchAt = Date.now();
    try {
      const s = (await askEngine(call.id, suggestBody(recent, { manual: true })))?.[0];
      if (s && state.call?.id === call.id) helpCache = { suggestion: s, at: Date.now() };
    } finally {
      helpPrefetchBusy = false;
    }
  }

  async function runSuggestions(latest: TranscriptSegment) {
    const call = state.call;
    if (!call) return;
    if (call.suggestions !== "openai") {
      const produced = await demoEngine.current.suggest(contextFor(recentFinalSegments()), latest);
      if (produced.length > 0 && state.call?.phase === "live") addSuggestions(produced);
      return;
    }
    // « Hop. », « Ouais. » : rien de neuf, la suggestion affichée reste la bonne.
    if (latest.source !== "prospect" || isFiller(latest.text, lastUserText())) return;
    if (openaiSuggestBusy) {
      queuedLatest = latest;
      return;
    }
    openaiSuggestBusy = true;
    try {
      const produced = await suggestionsFor(call.id, latest);
      // Le prospect a déjà enchaîné : une réplique sur la phrase d'avant casserait le fil.
      if (queuedLatest || state.call?.id !== call.id || state.call.phase !== "live" || state.call.paused) return;
      const fresh = produced.filter((p) => !alreadyShown(p));
      if (fresh.length > 0) addSuggestions(fresh);
    } finally {
      openaiSuggestBusy = false;
      const next = queuedLatest;
      queuedLatest = null;
      if (next && state.call?.id === call.id) void runSuggestions(next);
    }
  }

  async function suggestionsFor(callId: string, latest: TranscriptSegment): Promise<Suggestion[]> {
    // Suggestion déjà préparée pendant qu'il parlait, sur presque la même phrase : affichage immédiat.
    const spec = speculation;
    let produced: Suggestion[] | null = null;
    if (spec && spec.itemId === latest.clientId && Date.now() - spec.at < 20_000 && closeEnough(spec.text, latest.text)) {
      speculation = null;
      produced = (await spec.promise)?.map((x) => ({ ...x, triggerText: latest.text.slice(0, 500), offsetMs: latest.offsetMs })) ?? null;
    }
    produced ??= await askEngine(callId, suggestBody(recentFinalSegments()));
    // Moteur de secours (mots-clés) seulement si l'IA est injoignable, jamais quand elle choisit de se taire.
    return produced ?? demoEngine.current.suggest(contextFor(recentFinalSegments()), latest);
  }

  /** Même titre ou même réplique qu'une suggestion récente : l'afficher de nouveau ferait tourner en rond. */
  function alreadyShown(p: Suggestion) {
    return state.suggestions.slice(-8).some((x) => x.title === p.title || Boolean(x.say && p.say && sameLine(x.say, p.say)));
  }

  /** Garde les 40 dernières suggestions, plus toutes celles épinglées. */
  function addSuggestions(produced: Suggestion[]) {
    const callId = state.call?.id;
    if (!callId) return;
    pendingSuggestions.push(...produced.map((p) => ({ ...p, callId })));
    setState((s) => {
      const all: AppState["suggestions"] = [...s.suggestions, ...produced];
      const keep = new Set(all.slice(-40).map((x) => x.clientId));
      return { ...s, suggestions: all.filter((x) => x.pinned || keep.has(x.clientId)) };
    });
  }

  /** Bouton « Aide » : une suggestion à la demande, à partir des derniers échanges. */
  async function requestHelp() {
    const call = state.call;
    if (!call || call.phase !== "live" || call.paused || state.helpPending) return;
    setState({ helpPending: true });
    const recent = recentFinalSegments();
    let produced: Suggestion[] = [];
    // Suggestion préparée il y a moins de 45 s et pas encore affichée : on la montre tout de suite.
    const cached = helpCache;
    helpCache = null;
    if (cached && Date.now() - cached.at < 45_000 && !state.suggestions.some((x) => x.title === cached.suggestion.title)) {
      addSuggestions([{ ...cached.suggestion, clientId: `${cached.suggestion.clientId}-h` }]);
      setState({ helpPending: false });
      scheduleHelpPrefetch(0);
      return;
    }
    try {
      if (call.suggestions === "openai" && recent.length > 0) {
        produced = (await askEngine(call.id, suggestBody(recent, { manual: true })))?.slice(0, 1) ?? [];
      }
      if (produced.length === 0) produced = [demoEngine.current.help(contextFor(recent))];
      if (state.call?.phase === "live") addSuggestions(produced);
    } finally {
      setState({ helpPending: false });
    }
  }

  function contextFor(recent: TranscriptSegment[]) {
    return {
      recentSegments: recent,
      previous: state.suggestions.slice(-10).map((s) => ({ kind: s.kind, title: s.title })),
    };
  }

  function startUploader() {
    stopUploader();
    uploadTimer = setInterval(() => {
      void flushUploads(false);
      noteAlive();
    }, UPLOAD_INTERVAL_MS);
    noteAlive();
  }
  function stopUploader() {
    if (uploadTimer) clearInterval(uploadTimer);
    uploadTimer = null;
  }
  /** Note l'appel en cours sur l'appareil : s'il est coupé net, il sera clos au redémarrage avec la bonne durée. */
  function noteAlive() {
    const call = state.call;
    if (call?.id && call.phase === "live") void saveOpenCall({ id: call.id, startedAt: call.startedAt, lastAt: Date.now(), status: "live" });
  }

  /** Refus définitif du serveur (données refusées, appel supprimé ou clos) : réessayer ne changerait rien. */
  const isRejected = (e: ApiError) => [400, 403, 404, 409, 410, 413, 422].includes(e.status);

  let flushing: Promise<boolean> | null = null;
  /** Envoie les lots en attente. Renvoie false s'il en reste (serveur injoignable). */
  async function flushUploads(force: boolean): Promise<boolean> {
    if (flushing) {
      const done = await flushing;
      if (!force || (done && pendingSegments.length + pendingSuggestions.length === 0)) return done;
    }
    flushing = sendPending().finally(() => {
      flushing = null;
    });
    return flushing;
  }

  async function sendPending(): Promise<boolean> {
    /** Envoie une file, appel par appel. */
    async function drain<T extends { callId: string }>(queue: T[], path: string, toBody: (batch: T[]) => unknown) {
      while (queue.length > 0) {
        const callId = queue[0]!.callId;
        const batch = queue.filter((x) => x.callId === callId).slice(0, UPLOAD_BATCH);
        try {
          await api(`/api/extension/calls/${callId}/${path}`, { body: toBody(batch) });
        } catch (e) {
          if (!(e instanceof ApiError && isRejected(e))) throw e;
        }
        for (const x of batch) queue.splice(queue.indexOf(x), 1);
      }
    }
    try {
      await drain(pendingSegments, "segments", (b) => ({ segments: b.map(({ callId: _, ...x }) => x) }));
      await drain(pendingSuggestions, "suggestions", (b) => ({
        suggestions: b.map(({ clientId, kind, title, body, say, triggerText, offsetMs, engine }) => ({ clientId, kind, title, body: say ? `${body} À dire : « ${say} »` : body, triggerText, offsetMs, engine })),
      }));
      return true;
    } catch {
      // Les envois sont idempotents (identifiants client) : on réessaiera au prochain cycle.
      return false;
    }
  }

  async function requestGrant(source: "user" | "prospect"): Promise<GrantResponse> {
    const call = state.call;
    if (!call?.id || call.phase !== "live") return { ok: false, code: "no_call", message: "Aucun appel en cours." };
    try {
      const grant = await api<TranscriptionGrant>(`/api/extension/calls/${call.id}/transcription-token`, { body: { source } });
      return { ok: true, grant };
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError(0, "error", "Erreur inconnue.");
      if (err.code === "session_limit" || err.code === "daily_limit") patchCall({ notice: err.message });
      return { ok: false, code: err.code, message: err.message };
    }
  }

  // ---------------------------------------------------------------------------------------
  // Panneau latéral et overlay
  // ---------------------------------------------------------------------------------------
  /** Ferme le panneau latéral : il se ferme lui-même à réception de l'événement. */
  function closeSidePanels() {
    for (const p of ports) {
      try {
        p.postMessage({ type: "closeSidePanel" } satisfies UiEvent);
      } catch {
        /* port fermé */
      }
    }
  }

  async function openSidePanel(tabId: number) {
    try {
      await chrome.sidePanel.setOptions({ tabId, path: "sidepanel.html", enabled: true });
      await chrome.sidePanel.open({ tabId });
      setState((s) => ({ ...s, ui: { ...s.ui, mode: "sidepanel" } }));
    } catch {
      toast("Ouvre le panneau latéral depuis l'icône SwayCall de la barre d'outils.");
    }
  }

  // ---------------------------------------------------------------------------------------
  // Connexions des interfaces
  // ---------------------------------------------------------------------------------------
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== "ui" || port.sender?.id !== chrome.runtime.id) return;
    ports.add(port);
    let surface: string | null = null;
    // Onglet de l'interface (overlay Meet) : les commandes avec tabId < 0 visent cet onglet.
    const senderTabId = port.sender?.tab?.id ?? null;
    port.postMessage({ type: "tab", tabId: senderTabId } satisfies UiEvent);
    port.postMessage({ type: "state", state } satisfies UiEvent);
    port.onDisconnect.addListener(() => {
      ports.delete(port);
      if (surface === "sidepanel") setState((s) => ({ ...s, ui: { ...s.ui, sidePanelOpen: false, mode: "overlay" } }));
    });
    port.onMessage.addListener((cmd: UiCommand) => {
      switch (cmd.type) {
        case "hello":
          surface = cmd.surface;
          if (cmd.surface === "sidepanel") setState((s) => ({ ...s, ui: { ...s.ui, sidePanelOpen: true, mode: "sidepanel" } }));
          if (state.auth.status === "signed_in" && cmd.surface !== "overlay") void loadContext();
          break;
        case "ping":
          break;
        case "pair":
          void startPairing();
          break;
        case "signOut":
          void signOut();
          break;
        case "refreshContext":
          void loadContext();
          break;
        case "start":
          void startCall(cmd.options.tabId < 0 && senderTabId != null ? { ...cmd.options, tabId: senderTabId } : cmd.options);
          break;
        case "stop":
          void stopCall("completed");
          break;
        case "pause":
          if (state.call?.phase === "live") {
            patchCall({ paused: cmd.paused });
            void chrome.runtime.sendMessage({ type: "offscreen/pause", target: "offscreen", paused: cmd.paused } satisfies RuntimeMessage).catch(() => undefined);
          }
          break;
        case "overlay":
          if (cmd.view !== "hidden") lastVisibleView = cmd.view;
          setState((s) => ({ ...s, ui: { ...s.ui, overlay: cmd.view } }));
          break;
        case "openSidePanel":
          void openSidePanel(cmd.tabId < 0 && senderTabId != null ? senderTabId : cmd.tabId);
          break;
        case "useOverlay":
          lastVisibleView = cmd.view ?? "open";
          setState((s) => ({ ...s, ui: { ...s.ui, mode: "overlay", overlay: lastVisibleView } }));
          break;
        case "display": {
          // Changer d'affichage ne touche jamais à la capture ni à la transcription.
          // « full » : le panneau est ouvert par l'interface dans le prolongement du clic.
          lastVisibleView = "prompter";
          const display = cmd.mode === "full" ? "prompter" : cmd.mode;
          setState((s) => ({ ...s, ui: { ...s.ui, overlay: "prompter", display } }));
          if (cmd.mode !== "full") closeSidePanels();
          break;
        }
        case "closeSidePanel":
          closeSidePanels();
          break;
        case "pin":
          setState((s) => ({ ...s, suggestions: s.suggestions.map((x) => (x.clientId === cmd.clientId ? { ...x, pinned: cmd.pinned } : x)) }));
          break;
        case "help":
          void requestHelp();
          break;
        case "feedback": {
          setState((s) => ({ ...s, suggestions: s.suggestions.map((x) => (x.clientId === cmd.clientId ? { ...x, feedback: cmd.value } : x)) }));
          const callId = state.call?.id;
          if (callId) {
            // La suggestion doit d'abord être enregistrée (envoi groupé), puis on note le retour.
            void flushUploads(true)
              .then(() => api(`/api/extension/calls/${callId}/suggestions`, { method: "PATCH", body: { clientId: cmd.clientId, feedback: cmd.value } }))
              .catch(() => undefined);
          }
          break;
        }
        case "openMicPermission":
          void chrome.tabs.create({ url: chrome.runtime.getURL("/permission.html") });
          break;
        case "openApp":
          if (cmd.path.startsWith("/")) void chrome.tabs.create({ url: `${APP_URL}${cmd.path}` });
          break;
      }
    });
  });

  chrome.runtime.onMessage.addListener((msg: RuntimeMessage, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id) return false;
    switch (msg.type) {
      case "ui/openSidePanel": {
        // Appel synchrone : Chrome n'ouvre le panneau que dans la foulée d'un geste utilisateur.
        const tabId = sender.tab?.id;
        if (tabId == null || !platformFor(sender.tab?.url)?.isInMeeting(sender.tab?.url ?? "")) return false;
        chrome.sidePanel.open({ tabId }).then(
          () => sendResponse({ ok: true }),
          () => sendResponse({ ok: false }),
        );
        return true;
      }
      case "meeting/left": {
        // L'utilisateur a quitté la réunion (Meet n'affiche plus les commandes d'appel) :
        // la session est clôturée proprement, transcription et suggestions déjà envoyées comprises.
        const tabId = sender.tab?.id;
        void ready.then(() => {
          if (tabId != null && state.call?.tabId === tabId && state.call.phase === "live") {
            void stopCall("completed").then(() => toast("Rendez-vous terminé : SwayCall s'est désactivé et a enregistré la session."));
          }
        });
        return false;
      }
      case "bridge/presence":
        sendResponse({ version: EXTENSION_VERSION, connected: state.auth.status === "signed_in" });
        return false;
      case "bridge/connect":
        void startPairing();
        sendResponse({ ok: true });
        return false;
      case "bridge/authCode":
        void completePairing(msg.code, msg.state).then(sendResponse);
        return true;
      case "offscreen/grant":
        void requestGrant(msg.source).then(sendResponse);
        return true;
      case "offscreen/transcript":
        onTranscript(msg);
        return false;
      case "offscreen/capture": {
        const call = state.call;
        if (call) {
          patchCall({ capture: { ...call.capture, [msg.source]: msg.state } });
          if (msg.source === "mic" && msg.state === "denied") {
            setState({ micPermission: "denied" });
            patchCall({ notice: "Micro non autorisé : seule la voix du prospect est transcrite. Autorise le micro pour transcrire ta voix." });
          }
          if (msg.source === "mic" && msg.state === "on") setState({ micPermission: "granted" });
          if (msg.source === "tab" && msg.state === "error") patchCall({ error: msg.detail ?? "La capture de l'onglet s'est arrêtée." });
        }
        return false;
      }
      case "offscreen/status": {
        const call = state.call;
        if (call) patchCall({ transcriptionStatus: { ...call.transcriptionStatus, [msg.source]: msg.status } });
        return false;
      }
      case "offscreen/keepalive":
        return false;
      case "offscreen/turnHint":
        onTurnHint(msg.source);
        return false;
      case "mic/result":
        setState({ micPermission: msg.granted ? "granted" : "denied" });
        // Autorisation donnée pendant un appel réel : le micro reprend tout seul.
        if (msg.granted && state.call?.phase === "live" && state.call.capture.mic !== "on") {
          patchCall({ notice: null, capture: { ...state.call.capture, mic: "starting" } });
          void chrome.runtime.sendMessage({ type: "offscreen/retryMic", target: "offscreen" } satisfies RuntimeMessage).catch(() => undefined);
        }
        return false;
      default:
        return false;
    }
  });

  // Fermeture ou navigation de l'onglet de réunion : on termine proprement l'appel.
  // `ready` : si l'événement réveille le service worker, l'appel n'est pas encore restauré.
  chrome.tabs.onRemoved.addListener(async (tabId) => {
    await ready;
    if (state.call?.tabId === tabId && state.call.phase === "live") void stopCall("interrupted");
  });
  chrome.tabs.onUpdated.addListener(async (tabId, info) => {
    if (!info.url) return;
    await ready;
    if (state.call?.tabId !== tabId || state.call.phase !== "live") return;
    if (!platformFor(info.url)?.isInMeeting(info.url)) void stopCall("interrupted");
  });

  // Raccourci clavier : il « invoque » l'extension sur l'onglet, ce qui autorise la capture.
  chrome.commands.onCommand.addListener(async (command, tab) => {
    // Afficher / masquer SwayCall sur la réunion, en revenant au dernier affichage choisi.
    if (command === "toggle-overlay") {
      setState((s) => {
        const visible = s.ui.mode === "overlay" && s.ui.overlay !== "hidden";
        return { ...s, ui: { ...s.ui, mode: "overlay", overlay: visible ? "hidden" : lastVisibleView } };
      });
      return;
    }
    if (command !== "start-copilot" || !tab?.id) return;
    // Pendant un appel, le raccourci ramène simplement le prompteur.
    const callLive = state.call?.phase === "live" && state.call.tabId === tab.id;
    if (platformFor(tab.url)?.isInMeeting(tab.url ?? "")) setState((s) => ({ ...s, ui: { ...s.ui, overlay: callLive || s.ui.overlay === "prompter" ? "prompter" : "open", mode: "overlay" } }));
  });

  // Le panneau latéral n'est proposé que sur Google Meet.
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => undefined);

  // Réveille l'extension à l'ouverture de Chrome, pour clore un appel coupé net (voir ci-dessous).
  chrome.runtime.onStartup.addListener(() => undefined);

  // Restauration après redémarrage du service worker.
  const ready = (async () => {
    const { snapshot } = (await chrome.storage.session.get("snapshot")) as {
      snapshot?: Pick<AppState, "call" | "segments" | "suggestions" | "ui"> & { memory?: string };
    };
    if (snapshot) {
      // Instantané d'une version précédente : les champs d'interface ajoutés depuis prennent leur valeur par défaut.
      const { memory, ...saved } = snapshot;
      callMemory = memory ?? "";
      state = { ...state, ...saved, ui: { ...initialState.ui, ...snapshot.ui } };
      if (state.call?.phase === "live") startUploader();
    }
  })();
  void ready.then(async () => {
    await loadAccount();
    // L'onglet a disparu pendant l'arrêt du service worker.
    const call = state.call;
    if (call?.phase === "live" && !(await chrome.tabs.get(call.tabId).catch(() => null))) await stopCall("interrupted");
    // Appels jamais clos (Chrome fermé, serveur injoignable) : on les termine avec leur vraie durée.
    if (state.auth.status !== "signed_in") return;
    for (const c of Object.values(await readOpenCalls())) if (c.id !== state.call?.id || state.call.phase !== "live") await tryClose(c, true);
    // Service worker arrêté au milieu d'une clôture : l'interface ne reste pas bloquée.
    if (state.call?.phase === "ending") patchCall({ phase: "ended", endedAt: Date.now() });
  });
});
