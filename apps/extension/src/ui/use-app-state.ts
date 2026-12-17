import { useCallback, useEffect, useRef, useState } from "react";
import type { UiCommand, UiEvent } from "@/lib/messages";
import { initialState, type AppState } from "@/lib/state";
import { extensionAlive } from "@/lib/ext-context";

/**
 * Connexion d'une interface au service worker. Reconnexion automatique si le service worker
 * redémarre ; un battement régulier le garde actif pendant un appel.
 */
export function useAppState(surface: "overlay" | "sidepanel" | "popup", tabId?: number) {
  const [state, setState] = useState<AppState>(initialState);
  const [toast, setToast] = useState<string | null>(null);
  const [ownTabId, setOwnTabId] = useState<number | null>(null);
  /** true si l'extension a été rechargée : ce script ne peut plus lui parler (recharger la page). */
  const [orphaned, setOrphaned] = useState(false);
  const portRef = useRef<chrome.runtime.Port | null>(null);

  useEffect(() => {
    let disposed = false;
    let heartbeat: ReturnType<typeof setInterval> | null = null;
    let toastTimer: ReturnType<typeof setTimeout> | null = null;
    const connect = () => {
      if (disposed) return;
      if (!extensionAlive()) {
        setOrphaned(true);
        return;
      }
      let port: chrome.runtime.Port;
      try {
        port = chrome.runtime.connect({ name: "ui" });
      } catch {
        setOrphaned(true); // extension rechargée : le script de contenu est orphelin
        return;
      }
      portRef.current = port;
      port.onMessage.addListener((msg: UiEvent) => {
        if (msg.type === "state") setState(msg.state);
        // Changement de mode d'affichage : le panneau latéral se ferme lui-même.
        if (msg.type === "closeSidePanel" && surface === "sidepanel") window.close();
        if (msg.type === "tab") setOwnTabId(msg.tabId);
        if (msg.type === "toast") {
          setToast(msg.message);
          if (toastTimer) clearTimeout(toastTimer);
          toastTimer = setTimeout(() => setToast(null), 6000);
        }
      });
      port.onDisconnect.addListener(() => {
        portRef.current = null;
        if (disposed) return;
        if (!extensionAlive()) {
          setOrphaned(true);
          return;
        }
        setTimeout(connect, 500);
      });
      post(port, { type: "hello", surface, tabId });
    };
    connect();
    heartbeat = setInterval(() => {
      if (portRef.current) post(portRef.current, { type: "ping" });
    }, 20_000);
    return () => {
      disposed = true;
      if (heartbeat) clearInterval(heartbeat);
      try {
        portRef.current?.disconnect();
      } catch {
        /* port déjà fermé */
      }
    };
  }, [surface, tabId]);

  // Un port fermé (extension rechargée) lève une erreur : on la capte et on bascule en « orphelin ».
  const post = useCallback((port: chrome.runtime.Port, cmd: UiCommand) => {
    try {
      port.postMessage(cmd);
    } catch {
      if (!extensionAlive()) setOrphaned(true);
    }
  }, []);
  const send = useCallback(
    (cmd: UiCommand) => {
      if (portRef.current) post(portRef.current, cmd);
      else if (!extensionAlive()) setOrphaned(true);
    },
    [post],
  );
  return { state, send, toast, ownTabId, orphaned, dismissToast: () => setToast(null) };
}
