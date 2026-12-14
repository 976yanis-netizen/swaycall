import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";

/**
 * URL de l'application web SwayCall. Le script de contenu "pont" n'est injecté que sur cette origine.
 * Modifiable via WXT_APP_URL (ex. https://app.swaycall.fr).
 */
const env = { ...loadEnv(process.env.NODE_ENV === "production" ? "production" : "development", process.cwd(), "WXT_"), ...process.env };
const APP_URL = (env.WXT_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const appOrigin = new URL(APP_URL).origin;

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: "SwayCall — Copilote commercial",
    short_name: "SwayCall",
    description: "Ton copilote commercial pendant tes rendez-vous Google Meet : les bons mots, au bon moment.",
    // Permissions limitées au strict nécessaire.
    permissions: ["storage", "tabCapture", "offscreen", "sidePanel", "activeTab", "tabs"],
    host_permissions: ["https://meet.google.com/*", `${appOrigin}/*`],
    action: { default_title: "SwayCall" },
    // Seule la police de l'overlay est exposée, et uniquement à Google Meet.
    web_accessible_resources: [{ resources: ["fonts/manrope.woff2"], matches: ["https://meet.google.com/*"] }],
    commands: {
      "start-copilot": {
        suggested_key: { default: "Alt+Shift+S" },
        description: "Démarrer ou afficher le copilote sur l'onglet Google Meet",
      },
      "toggle-overlay": {
        suggested_key: { default: "Alt+Shift+H" },
        description: "Afficher ou masquer SwayCall sur la réunion",
      },
    },
  },
});
