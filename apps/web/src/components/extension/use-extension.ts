"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Détection de l'extension SwayCall depuis l'application web.
 * Le script de contenu de l'extension (injecté uniquement sur le domaine de l'app)
 * répond aux messages ci-dessous. Aucun secret ne transite par ce canal.
 */
export type ExtensionPresence =
  | { state: "checking" }
  | { state: "absent" }
  | { state: "present"; version: string; connected: boolean };

const APP_SOURCE = "swaycall-app";
const EXT_SOURCE = "swaycall-extension";

export function useExtensionPresence() {
  const [presence, setPresence] = useState<ExtensionPresence>({ state: "checking" });

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const data = event.data as { source?: string; type?: string; version?: string; connected?: boolean };
      if (data?.source !== EXT_SOURCE) return;
      if (data.type === "PRESENCE") {
        setPresence({ state: "present", version: String(data.version ?? ""), connected: Boolean(data.connected) });
      }
    };
    window.addEventListener("message", onMessage);
    const ping = () => window.postMessage({ source: APP_SOURCE, type: "PING" }, window.location.origin);
    ping();
    const retry = window.setTimeout(ping, 600);
    const timeout = window.setTimeout(() => setPresence((p) => (p.state === "checking" ? { state: "absent" } : p)), 1500);
    // Re-vérifie quand l'utilisateur revient sur l'onglet (après installation ou association).
    const onFocus = () => ping();
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("focus", onFocus);
      window.clearTimeout(retry);
      window.clearTimeout(timeout);
    };
  }, []);

  const requestConnect = useCallback(() => {
    window.postMessage({ source: APP_SOURCE, type: "CONNECT" }, window.location.origin);
  }, []);

  return { presence, requestConnect };
}
