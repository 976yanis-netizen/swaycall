import type { AppState, DisplayMode, OverlayView, StartOptions } from "./state";
import type { TranscriptionGrant } from "@swaycall/shared";

/** Commandes envoyées par les interfaces au service worker (via port "ui"). */
export type UiCommand =
  | { type: "hello"; surface: "overlay" | "sidepanel" | "popup"; tabId?: number }
  | { type: "ping" }
  | { type: "pair" }
  | { type: "signOut" }
  | { type: "refreshContext" }
  | { type: "start"; options: StartOptions }
  | { type: "stop" }
  | { type: "pause"; paused: boolean }
  | { type: "overlay"; view: OverlayView }
  | { type: "openSidePanel"; tabId: number }
  | { type: "useOverlay"; view?: "open" | "prompter" }
  /** Présence pendant l'appel ; « full » = prompteur + panneau latéral (ouvert par l'interface au clic). */
  | { type: "display"; mode: DisplayMode | "full" }
  /** Fermer le panneau latéral (le panneau se ferme lui-même à réception de closeSidePanel). */
  | { type: "closeSidePanel" }
  | { type: "feedback"; clientId: string; value: "useful" | "not_useful" }
  | { type: "pin"; clientId: string; pinned: boolean }
  | { type: "help" }
  | { type: "openMicPermission" }
  | { type: "openApp"; path: string };

export type UiEvent =
  | { type: "state"; state: AppState }
  | { type: "toast"; message: string }
  | { type: "tab"; tabId: number | null }
  /** Demande au panneau latéral de se fermer (changement de mode d'affichage). */
  | { type: "closeSidePanel" };

/** Messages ponctuels (chrome.runtime.sendMessage). */
export type RuntimeMessage =
  // Pont avec l'application web
  | { type: "bridge/presence" }
  | { type: "bridge/connect" }
  | { type: "bridge/authCode"; code: string; state: string }
  // Document hors écran -> service worker
  | { type: "offscreen/grant"; source: "user" | "prospect" }
  | { type: "offscreen/transcript"; source: "user" | "prospect"; itemId: string; text: string; final: boolean; offsetMs: number }
  | { type: "offscreen/capture"; source: "mic" | "tab"; state: "on" | "starting" | "denied" | "error" | "off"; detail?: string }
  | { type: "offscreen/status"; source: "user" | "prospect"; status: import("@swaycall/shared").TranscriptionStatus; detail?: string }
  | { type: "offscreen/keepalive" }
  /** La transcription prévoit que l'interlocuteur a probablement fini sa phrase. */
  | { type: "offscreen/turnHint"; source: "user" | "prospect" }
  // Service worker -> document hors écran
  | { type: "offscreen/start"; target: "offscreen"; streamId: string; startedAt: number }
  | { type: "offscreen/stop"; target: "offscreen" }
  | { type: "offscreen/pause"; target: "offscreen"; paused: boolean }
  | { type: "offscreen/retryMic"; target: "offscreen" }
  // Overlay Meet -> service worker : ouvrir le panneau latéral dans le prolongement du clic
  | { type: "ui/openSidePanel" }
  // Overlay Meet -> service worker : l'utilisateur a quitté la réunion (commandes d'appel disparues)
  | { type: "meeting/left" }
  // Page d'autorisation du micro
  | { type: "mic/result"; granted: boolean };

export type GrantResponse = { ok: true; grant: TranscriptionGrant } | { ok: false; code: string; message: string };
