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

/**
 * Copie installée à la main (hors Store) : sans clé, Chrome déduit l'identifiant du chemin du dossier, donc un
 * identifiant différent sur chaque ordinateur, refusé par EXTENSION_ALLOWED_IDS. Cette clé publique fixe
 * gnjcgojmcaodbbjljjiiphefpkkgpnnp partout. Jamais dans le paquet du Store, qui a son propre identifiant.
 */
const MANUAL_COPY = process.env.WXT_COPIE_MANUELLE === "1";
const MANUAL_COPY_KEY =
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEArgH340BwPmr4gJ/WB8dmOSKSveasUFUlUYvNL/iRhYy3PmcCgVeiG/xzCrHwq3Q3G/v1bnpb4BnCO9T7HmVJzb8rT/jlwTZOlae3UXH5GOB3MDPAPJO/RVleT5HcYbROhgj/rHMILJipFmxiLkBzF6Q9aQjVJIAeGEF3e9gXTIxOVBk14FTXvHe40i5FwMD1DLTS6hpulDEgytBwH+P5jcC/sQBElOFDTm8o5SdwoGAB8vztrTOrJVzEmQDhkiS7DEDXdJ2PouXeTPvy6uGFT5HAXWFvlbHWeBE4YWcTXU/eHVOiJdBgyMWzdbJ0qne1lM2dbHIKS9CaAy+kwyH4hQIDAQAB";

export default defineConfig({
  srcDir: "src",
  ...(MANUAL_COPY && { zip: { artifactTemplate: "{{name}}-{{version}}-copie-manuelle.zip" } }),
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    ...(MANUAL_COPY && { key: MANUAL_COPY_KEY }),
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
