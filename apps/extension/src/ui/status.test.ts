import { describe, expect, it } from "vitest";
import { copilotStatus } from "./status";
import { initialState, type AppState, type CallState } from "../lib/state";
import { platformFor } from "../lib/platforms";

const call = (patch: Partial<CallState> = {}): CallState => ({
  id: "c",
  title: "Appel",
  tabId: 1,
  startedAt: 0,
  phase: "live",
  transcription: "openai",
  suggestions: "demo",
  capture: { mic: "on", tab: "on" },
  transcriptionStatus: { user: "live", prospect: "live" },
  notice: null,
  error: null,
  paused: false,
  copilotName: null,
  offerName: null,
  ...patch,
});
const st = (c: CallState | null, extra: Partial<AppState> = {}): AppState => ({ ...initialState, call: c, ...extra });

describe("copilotStatus", () => {
  it("dit clairement quand SwayCall écoute, est en pause ou ne capte rien", () => {
    expect(copilotStatus(st(null))).toBeNull();
    expect(copilotStatus(st(call()))?.tone).toBe("live");
    expect(copilotStatus(st(call({ paused: true })))?.label).toBe("En pause");
    expect(copilotStatus(st(call({ transcription: "demo" })))?.tip).toMatch(/aucune conversation réelle/);
    expect(copilotStatus(st(call({ phase: "starting" })))?.tone).toBe("busy");
    expect(copilotStatus(st(call({ phase: "ended" })))?.label).toBe("Désactivé");
  });
  it("signale les problèmes de capture et de connexion", () => {
    expect(copilotStatus(st(call({ capture: { mic: "on", tab: "error" } })))?.tone).toBe("error");
    expect(copilotStatus(st(call({ transcriptionStatus: { user: "live", prospect: "reconnecting" } })))?.label).toBe("Reconnexion…");
    const mic = copilotStatus(st(call({ capture: { mic: "denied", tab: "on" } }), { micPermission: "denied" }));
    expect(mic?.tone).toBe("warn");
    expect(mic?.action).toBe("micPermission");
  });
  it("la pause prime : rien n'est capté, quoi qu'il arrive à la transcription", () => {
    expect(copilotStatus(st(call({ paused: true, transcriptionStatus: { user: "paused", prospect: "paused" } })))?.tone).toBe("paused");
  });
});

describe("Fin du rendez-vous (Google Meet)", () => {
  const meet = platformFor("https://meet.google.com/abc-defg-hij")!;
  const doc = (found: boolean) => ({ querySelector: () => (found ? {} : null) }) as unknown as Document;
  it("repère les commandes d'appel", () => {
    expect(meet.hasCallControls?.(doc(true))).toBe(true);
    expect(meet.hasCallControls?.(doc(false))).toBe(false);
  });
});
