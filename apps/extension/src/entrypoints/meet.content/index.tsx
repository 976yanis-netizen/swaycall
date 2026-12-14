import { createRoot, type Root } from "react-dom/client";
import "@/ui/styles.css";
import { Overlay } from "./overlay";
import { platformFor } from "@/lib/platforms";

/**
 * Overlay flottant sur Google Meet, isolé dans un Shadow DOM (aucun conflit de style avec Meet).
 * Aucun jeton ni secret n'est présent ici : l'overlay ne fait qu'afficher l'état du service worker.
 */
export default defineContentScript({
  matches: ["https://meet.google.com/*"],
  cssInjectionMode: "ui",
  runAt: "document_idle",
  async main(ctx) {
    // La police est déclarée dans le document : @font-face est ignoré à l'intérieur d'un Shadow DOM.
    const font = document.createElement("style");
    font.textContent = `@font-face{font-family:"SwayCall Manrope";font-style:normal;font-weight:200 800;font-display:swap;src:url("${chrome.runtime.getURL("/fonts/manrope.woff2")}") format("woff2");}`;
    document.head.append(font);

    const ui = await createShadowRootUi<Root>(ctx, {
      name: "swaycall-copilot",
      position: "inline",
      anchor: "body",
      append: "last",
      isolateEvents: true,
      onMount(container) {
        const host = document.createElement("div");
        container.append(host);
        const root = createRoot(host);
        root.render(<Overlay />);
        return root;
      },
      onRemove(root) {
        root?.unmount();
        font.remove();
      },
    });
    ui.mount();

    // Extension rechargée ou mise à jour : WXT retire l'interface. On laisse à la place un petit
    // message en DOM simple (aucun appel chrome.*) qui invite à recharger la page.
    ctx.onInvalidated(() => {
      if (!platformFor(location.href)?.isInMeeting(location.href)) return;
      showReloadNotice();
    });
  },
});

function showReloadNotice() {
  if (document.getElementById("swaycall-reload-notice")) return;
  const box = document.createElement("div");
  box.id = "swaycall-reload-notice";
  box.setAttribute("role", "status");
  box.style.cssText =
    "position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483646;display:flex;align-items:center;gap:12px;" +
    "padding:6px 6px 6px 14px;border-radius:9999px;background:#fff;color:#0c1a15;border:1px solid #a9ead1;" +
    "box-shadow:0 10px 28px -14px rgba(12,26,21,.5);font:500 13px/1.3 Manrope,ui-sans-serif,system-ui,-apple-system,sans-serif;";
  const text = document.createElement("span");
  text.textContent = "SwayCall a été mis à jour.";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Recharge la page Meet";
  btn.style.cssText = "height:32px;padding:0 12px;border:0;border-radius:9999px;background:#0c3a2b;color:#fff;font:inherit;font-weight:650;cursor:pointer;";
  btn.addEventListener("click", () => location.reload());
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "Fermer");
  close.style.cssText = "width:28px;height:28px;border:0;border-radius:9999px;background:transparent;color:#5d6d66;font-size:18px;cursor:pointer;";
  close.addEventListener("click", () => box.remove());
  box.append(text, btn, close);
  document.body.append(box);
}
