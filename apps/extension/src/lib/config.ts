/** Configuration de l'extension. L'URL de l'app est fixée au build (WXT_APP_URL). */
export const APP_URL: string = (import.meta.env.WXT_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const APP_ORIGIN = new URL(APP_URL).origin;
export const EXTENSION_VERSION = chrome.runtime.getManifest().version;
/** Lot maximal de segments ou suggestions envoyés en une requête. */
export const UPLOAD_BATCH = 40;
/** Délai entre deux envois groupés au backend. Espacé : chaque requête compte dans le quota de calcul de l'hébergeur. */
export const UPLOAD_INTERVAL_MS = 15_000;
