import { useCallback, useEffect, useRef, useState } from "react";
import type { UiCommand, UiEvent } from "@/lib/messages";
import { initialState, type AppState } from "@/lib/state";

/**
 * Connexion d'une interface au service worker. Reconnexion automatique si le service worker
 * redémarre ; un battement régulier le garde actif pendant un appel.
 */
export function useAppState(surface: "overlay" | "sidepanel" | "popup", tabId?: number) {
  const [state, setState] = useState<AppState>(initialState);
  const [toast, setToast] = useState<string | null>(null);
  const [ownTabId, setOwnTabId] = useState<number | null>(null);
  const portRef = useRef<chrome.runtime.Port | null>(null);

  useEffect(() => {
    let disposed = false;
    let heartbeat: ReturnType<typeof setInterval> | null = null;
    let toastTimer: ReturnType<typeof setTimeout> | null = null;
    const connect = () => {
      if (disposed) return;
      let port: chrome.runtime.Port;
      try {
        port = chrome.runtime.connect({ name: "ui" });
      } catch {
        return; // extension rechargée : le script de contenu est orphelin
      }
      portRef.current = port;
      port.onMessage.addListener((msg: UiEvent) => {
        if (msg.type === "state") setState(msg.state);
        if (msg.type === "tab") setOwnTabId(msg.tabId);
        if (msg.type === "toast") {
          setToast(msg.message);
          if (toastTimer) clearTimeout(toastTimer);
          toastTimer = setTimeout(() => setToast(null), 6000);
        }
      });
      port.onDisconnect.addListener(() => {
        portRef.current = null;
        if (!disposed) setTimeout(connect, 500);
      });
      port.postMessage({ type: "hello", surface, tabId } satisfies UiCommand);
    };
    connect();
    heartbeat = setInterval(() => portRef.current?.postMessage({ type: "ping" } satisfies UiCommand), 20_000);
    return () => {
      disposed = true;
      if (heartbeat) clearInterval(heartbeat);
      portRef.current?.disconnect();
    };
  }, [surface, tabId]);

  const send = useCallback((cmd: UiCommand) => portRef.current?.postMessage(cmd), []);
  return { state, send, toast, ownTabId, dismissToast: () => setToast(null) };
}
