import type { ExtensionContextPayload, Suggestion, TranscriptionStatus } from "@swaycall/shared";

/** État partagé, diffusé par le service worker à toutes les interfaces (overlay, panneau, popup). */
export type CaptureState = "off" | "starting" | "on" | "denied" | "error";
export type CallPhase = "starting" | "live" | "ending" | "ended" | "error";
export type SurfaceMode = "overlay" | "sidepanel";
/** « prompter » : barre fine en haut de la réunion, suggestion du moment en grand. */
export type OverlayView = "open" | "minimized" | "maximized" | "prompter" | "hidden";

export interface UiSegment {
  id: string;
  source: "user" | "prospect";
  text: string;
  offsetMs: number;
  final: boolean;
}

export interface CallState {
  id: string;
  title: string;
  tabId: number;
  startedAt: number;
  phase: CallPhase;
  transcription: "openai" | "demo";
  suggestions: "openai" | "demo";
  capture: { mic: CaptureState; tab: CaptureState };
  transcriptionStatus: { user: TranscriptionStatus; prospect: TranscriptionStatus };
  notice: string | null;
  error: string | null;
  /** Assistance suspendue : rien n'est transcrit ni suggéré, la capture reste prête. */
  paused: boolean;
  copilotName: string | null;
  offerName: string | null;
  endedAt?: number;
}

export interface AppState {
  auth:
    | { status: "loading" }
    | { status: "signed_out"; pairing: boolean; error: string | null }
    | { status: "signed_in"; firstName: string | null; email: string | null; workspaceName: string; transcription: "openai" | "demo" };
  context: ExtensionContextPayload | null;
  call: CallState | null;
  segments: UiSegment[];
  /** pinned : information épinglée par le vendeur, gardée en tête de liste pendant l'appel. */
  suggestions: (Suggestion & { feedback?: "useful" | "not_useful"; pinned?: boolean })[];
  /** Demande d'aide manuelle en cours (bouton « Aide »). */
  helpPending?: boolean;
  /** Repère instantané : mot-clé reconnu dans les propos du prospect (pas une analyse). */
  cue?: { id: string; label: string; at: number } | null;
  ui: { mode: SurfaceMode; overlay: OverlayView; sidePanelOpen: boolean };
  micPermission: "unknown" | "granted" | "denied";
}

export const initialState: AppState = {
  auth: { status: "loading" },
  context: null,
  call: null,
  segments: [],
  suggestions: [],
  ui: { mode: "overlay", overlay: "minimized", sidePanelOpen: false },
  micPermission: "unknown",
};

export interface StartOptions {
  tabId: number;
  mode: "live" | "demo";
  preparationId: string | null;
  copilotProfileId: string | null;
  offerId: string | null;
  prospectName: string | null;
  consentAcknowledged: true;
}
