import { createRoot, type Root } from "react-dom/client";
import "@/ui/styles.css";
import { Overlay } from "./overlay";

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
  },
});
