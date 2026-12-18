"use client";

import { useEffect } from "react";
import type { SiteEventInput, SitePresenceInput } from "@swaycall/shared";

/** Refus de la mesure, mémorisé dans ce navigateur (page Confidentialité). */
export const MEASURE_OPT_OUT_KEY = "sc-sans-mesure";

function refused() {
  // Signaux « ne pas suivre » du navigateur, puis choix fait sur la page Confidentialité.
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.globalPrivacyControl || nav.doNotTrack === "1") return true;
  try {
    return localStorage.getItem(MEASURE_OPT_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

/** Envoi en arrière-plan : la mesure ne doit jamais ralentir ni casser la page. */
export function sendSiteEvent(event: SiteEventInput) {
  try {
    if (refused()) return;
    navigator.sendBeacon("/api/mesure", new Blob([JSON.stringify(event)], { type: "application/json" }));
  } catch {
    // Sans conséquence pour le visiteur.
  }
}

/** Signal de présence pour le direct du tableau d'audience. */
function sendPresence(presence: SitePresenceInput) {
  try {
    if (refused()) return;
    navigator.sendBeacon("/api/mesure/presence", new Blob([JSON.stringify(presence)], { type: "application/json" }));
  } catch {
    // Sans conséquence pour le visiteur.
  }
}

/** Toutes les 20 s tant que l'onglet est visible : un visiteur parti disparaît du direct en moins de 45 s, tout de suite s'il ferme la page. */
const PRESENCE_EVERY_MS = 20_000;

/** Provenance : lien marqué (?utm_source=…), sinon domaine du site précédent. */
function source() {
  const tagged = new URLSearchParams(location.search).get("utm_source");
  if (tagged) return tagged.toLowerCase();
  try {
    const host = new URL(document.referrer).hostname;
    return host && host !== location.hostname ? host.replace(/^www\./, "") : undefined;
  } catch {
    return undefined;
  }
}

let lastView = { path: "", at: 0 };

/** Compte la vue de la page et les clics sur ses liens et boutons. À poser sur les pages publiques uniquement. */
export function SiteMeasure({ path }: { path: SiteEventInput["path"] }) {
  useEffect(() => {
    // React monte deux fois les composants en développement.
    if (lastView.path !== path || Date.now() - lastView.at > 1000) {
      sendSiteEvent({ kind: "view", path, source: source() });
    }
    lastView = { path, at: Date.now() };

    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>("a, button, summary");
      if (!el) return;
      const label = el.getAttribute("aria-label") || el.textContent;
      const zone = el.closest<HTMLElement>("[data-zone]")?.dataset.zone;
      if (label?.trim()) sendSiteEvent({ kind: "click", path, label, zone });
    };
    document.addEventListener("click", onClick, { capture: true });

    const src = source();
    const here = () => {
      if (document.visibilityState === "visible") sendPresence({ present: true, path, source: src });
    };
    const onVisibility = () => (document.visibilityState === "visible" ? here() : sendPresence({ present: false, path }));
    const onLeave = () => sendPresence({ present: false, path });
    here();
    const timer = setInterval(here, PRESENCE_EVERY_MS);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [path]);
  return null;
}
