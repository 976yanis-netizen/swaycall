import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppState } from "@/lib/state";

/** Service worker complet, avec un faux Chrome et une fausse API : vérifie le parcours d'un appel. */
class FakeApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}
const api = vi.fn();
vi.mock("@/lib/api", () => ({ api: (...a: unknown[]) => api(...a), ApiError: FakeApiError, exchangeCode: vi.fn() }));
vi.mock("@/lib/config", () => ({ APP_URL: "http://app.test", EXTENSION_VERSION: "0", UPLOAD_BATCH: 40, UPLOAD_INTERVAL_MS: 15_000 }));
vi.mock("@/lib/secure-store", () => ({ readRefresh: async () => ({ token: "t" }), clearTokens: async () => undefined }));

type Fn = (...a: any[]) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
const event = () => {
  const fns: Fn[] = [];
  return { addListener: (f: Fn) => void fns.push(f), emit: (...a: unknown[]) => fns.map((f) => f(...a)) };
};
const area = () => {
  let data: Record<string, unknown> = {};
  return {
    get: async (k: string | string[]) => structuredClone(Object.fromEntries([k].flat().filter((x) => x in data).map((x) => [x, data[x]]))),
    set: async (v: object) => void (data = { ...data, ...structuredClone(v) }),
    remove: async (k: string) => void delete data[k],
    clear: () => void (data = {}),
  };
};
const session = area();
const local = area();
let ev: Record<string, ReturnType<typeof event>>;
let state: AppState;
let send: Fn;
let suggest: (body: any) => unknown; // eslint-disable-line @typescript-eslint/no-explicit-any
let endFails = 0;
const calls = (part: string) => api.mock.calls.filter(([p]) => String(p).endsWith(part));

async function boot() {
  vi.resetModules();
  ev = Object.fromEntries(["connect", "message", "removed", "updated", "command", "startup"].map((k) => [k, event()]));
  vi.stubGlobal("defineBackground", (f: Fn) => f());
  vi.stubGlobal("chrome", {
    runtime: {
      id: "ext", getURL: (p: string) => `ext:/${p}`, onConnect: ev.connect, onMessage: ev.message, onStartup: ev.startup,
      getContexts: async () => [], ContextType: {}, sendMessage: async () => undefined,
    },
    offscreen: { createDocument: async () => undefined, closeDocument: async () => undefined, Reason: {} },
    storage: { session, local },
    tabs: { get: async () => ({ url: "https://meet.google.com/abc-defg-hij" }), onRemoved: ev.removed, onUpdated: ev.updated, create: async () => undefined },
    tabCapture: { getMediaStreamId: async () => "stream" },
    sidePanel: { setPanelBehavior: async () => undefined },
    commands: { onCommand: ev.command },
  });
  await import("@/entrypoints/background");
  const onMessage = event();
  ev.connect!.emit({
    name: "ui", sender: { id: "ext", tab: { id: 1 } }, onMessage, onDisconnect: event(),
    postMessage: (m: { type: string; state?: AppState }) => { if (m.state) state = m.state; },
  });
  send = (cmd) => onMessage.emit(cmd);
  await vi.advanceTimersByTimeAsync(10);
}
const start = async () => {
  send({ type: "start", options: { tabId: 1, mode: "live", preparationId: null, copilotProfileId: null, offerId: null, prospectName: null, consentAcknowledged: true } });
  await vi.advanceTimersByTimeAsync(10);
  expect(state.call?.phase).toBe("live");
};
let n = 0;
const say = (text: string, source = "prospect") => {
  ev.message!.emit({ type: "offscreen/transcript", source, itemId: `i${n++}`, text, final: true, offsetMs: n * 1000 }, { id: "ext" }, () => undefined);
  return vi.advanceTimersByTimeAsync(5);
};
const line = (title: string, text: string) => ({ suggestions: [{ clientId: title, kind: "question", title, body: "b", say: text, offsetMs: 0, engine: "openai" }] });

beforeEach(async () => {
  vi.useFakeTimers();
  session.clear();
  local.clear();
  n = 0;
  endFails = 0;
  suggest = () => ({ suggestions: [] });
  api.mockReset().mockImplementation(async (path: string, init?: { body?: any }) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (path.endsWith("/me")) return { user: { firstName: "A", email: "a@b.fr" }, workspace: { name: "W" }, features: { transcription: "openai" } };
    if (path.endsWith("/context")) return { copilots: [], offers: [], preparations: [] };
    if (path.endsWith("/calls")) return { callId: "c1", transcription: "openai", suggestions: "openai" };
    if (path.endsWith("/suggest")) return suggest(init!.body);
    if (path.endsWith("/end") && endFails-- > 0) throw new FakeApiError(503, "error", "saturé");
    return { memory: "m" };
  });
  await boot();
});
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe("suggestions pendant l'appel", () => {
  it("respecte le silence de l'IA, même avec un mot-clé", async () => {
    await start();
    await say("Franchement votre budget est trop cher pour nous.");
    expect(calls("/suggest")).toHaveLength(1);
    expect(state.suggestions).toEqual([]);
  });
  it("utilise le moteur de secours seulement si l'IA est injoignable", async () => {
    suggest = () => ({ suggestions: [], failed: true });
    await start();
    await say("Franchement votre budget est trop cher pour nous.");
    expect(state.suggestions[0]).toMatchObject({ engine: "demo", title: "Objection tarifaire" });
  });
  it("ne demande rien pour un mot de remplissage", async () => {
    await start();
    await say("Hop.");
    await say("Ouais.");
    expect(calls("/suggest")).toHaveLength(0);
  });
  it("transmet la réplique précédente et si elle a été dite, sans la répéter", async () => {
    await start();
    suggest = () => line("Décideur", "Qui valide le **budget** avec toi ?");
    await say("On regarde plusieurs solutions en ce moment.");
    await say("Et du coup, qui valide le budget avec toi ?", "user");
    suggest = () => line("Budget", "Avec toi, qui valide le budget ?");
    await say("C'est mon associé qui regarde ça.");
    expect(calls("/suggest").at(-1)![1].body.previous).toEqual([{ title: "Décideur", say: "Qui valide le **budget** avec toi ?", said: true }]);
    expect(state.suggestions).toHaveLength(1);
  });
  it("suit la dernière phrase quand le prospect enchaîne", async () => {
    await start();
    suggest = (b) => new Promise((r) => setTimeout(() => r(line(b.recent.at(-1).text, b.recent.at(-1).text)), 1000));
    await say("Notre site ne convertit plus assez.");
    await say("Surtout depuis la refonte de septembre.");
    await vi.advanceTimersByTimeAsync(2500);
    expect(state.suggestions.map((s) => s.title)).toEqual(["Surtout depuis la refonte de septembre."]);
  });
});

describe("clôture de l'appel", () => {
  it("réessaie quand le serveur refuse la fin, avec la vraie durée", async () => {
    await start();
    await vi.advanceTimersByTimeAsync(60_000);
    endFails = 2;
    send({ type: "stop" });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(state.call?.phase).toBe("ended");
    expect(calls("/end")).toHaveLength(3);
    expect(calls("/end").at(-1)![1].body).toEqual({ status: "completed", durationSeconds: 60 });
    expect(await local.get("openCalls")).toEqual({ openCalls: {} });
  });
  it("ferme au redémarrage de Chrome un appel coupé net", async () => {
    await start();
    await vi.advanceTimersByTimeAsync(60_000);
    vi.clearAllTimers();
    session.clear(); // Chrome fermé : la mémoire de session disparaît
    vi.setSystemTime(Date.now() + 3_600_000);
    await boot();
    expect(calls("/end")).toHaveLength(1);
    expect(calls("/end")[0]![1].body).toEqual({ status: "interrupted", durationSeconds: 60 });
  });
  it("ferme l'appel si la fermeture de l'onglet réveille l'extension", async () => {
    await start();
    await vi.advanceTimersByTimeAsync(5_000);
    vi.clearAllTimers();
    await boot();
    ev.removed!.emit(1);
    await vi.advanceTimersByTimeAsync(10);
    expect(calls("/end")).toHaveLength(1);
  });
  it("n'envoie jamais un reste de l'appel précédent dans le suivant", async () => {
    await start();
    await say("On veut avancer avant la fin du mois.");
    await vi.advanceTimersByTimeAsync(15_000);
    expect(calls("/segments").map(([p]) => p)).toEqual(["/api/extension/calls/c1/segments"]);
    expect(calls("/segments")[0]![1].body.segments[0]).not.toHaveProperty("callId");
  });
});
