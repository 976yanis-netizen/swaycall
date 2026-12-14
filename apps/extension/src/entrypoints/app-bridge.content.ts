import type { RuntimeMessage } from "@/lib/messages";

const APP_URL = (import.meta.env.WXT_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

/**
 * Pont entre l'application web SwayCall et l'extension, injecté UNIQUEMENT sur l'origine de l'app.
 * - PING -> PRESENCE (version, connectée ou non) : aucun secret.
 * - CONNECT -> lance l'association depuis l'extension.
 * - AUTH_CODE -> transmet le code à usage unique au service worker, qui l'échange avec son
 *   vérificateur PKCE (le code seul est inutilisable).
 */
export default defineContentScript({
  matches: [`${new URL(APP_URL).origin}/*`],
  runAt: "document_start",
  main() {
    const origin = window.location.origin;
    const reply = (data: Record<string, unknown>) => window.postMessage({ source: "swaycall-extension", ...data }, origin);

    window.addEventListener("message", async (event) => {
      if (event.source !== window || event.origin !== origin) return;
      const data = event.data as { source?: string; type?: string; code?: unknown; state?: unknown };
      if (data?.source !== "swaycall-app") return;
      try {
        if (data.type === "PING") {
          const r = (await chrome.runtime.sendMessage({ type: "bridge/presence" } satisfies RuntimeMessage)) as { version: string; connected: boolean };
          reply({ type: "PRESENCE", version: r.version, connected: r.connected });
        } else if (data.type === "CONNECT") {
          await chrome.runtime.sendMessage({ type: "bridge/connect" } satisfies RuntimeMessage);
        } else if (data.type === "AUTH_CODE" && typeof data.code === "string" && typeof data.state === "string") {
          const r = (await chrome.runtime.sendMessage({ type: "bridge/authCode", code: data.code, state: data.state } satisfies RuntimeMessage)) as {
            ok: boolean;
            message?: string;
          };
          reply({ type: "AUTH_RESULT", ok: r.ok, message: r.message });
        }
      } catch {
        if (data.type === "AUTH_CODE") reply({ type: "AUTH_RESULT", ok: false, message: "L'extension n'a pas pu terminer l'association." });
      }
    });
  },
});
