import { extensionAlive } from "./ext-context";

/**
 * Ouvre le panneau latéral Chrome depuis un clic. Chrome exige un geste utilisateur :
 * l'appel doit partir directement du gestionnaire de clic, sans attente avant.
 * - popup : chrome.sidePanel est disponible, on l'appelle directement ;
 * - overlay Meet (script de contenu) : message ponctuel au service worker, qui ouvre aussitôt.
 */
export function openSidePanelNow(surface: "overlay" | "sidepanel" | "popup", tabId: number | null) {
  if (!extensionAlive()) return;
  try {
    if (surface === "popup" && tabId != null && tabId >= 0) {
      void chrome.sidePanel.open({ tabId }).catch(() => undefined);
    } else if (surface === "overlay") {
      void chrome.runtime.sendMessage({ type: "ui/openSidePanel" }).catch(() => undefined);
    }
  } catch {
    /* le prompteur reste affiché même si Chrome refuse d'ouvrir le panneau */
  }
}
