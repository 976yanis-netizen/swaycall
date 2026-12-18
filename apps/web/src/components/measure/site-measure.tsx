"use client";

import { useEffect } from "react";
import type { SiteEventInput } from "@swaycall/shared";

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

/** Signal de présence pendant que la page est visible : le tableau voit le visiteur « en ce moment ». */
const PING_EVERY_MS = 15_000;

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

    // La vue compte déjà comme présence ; ensuite un signal toutes les 15 s, seulement onglet visible.
    const ping = () => document.visibilityState === "visible" && sendSiteEvent({ kind: "ping", path });
    const timer = setInterval(ping, PING_EVERY_MS);
    const onVisibility = () => (document.visibilityState === "visible" ? ping() : sendSiteEvent({ kind: "leave", path }));
    const onLeave = () => sendSiteEvent({ kind: "leave", path });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onLeave);
      clearInterval(timer);
    };
  }, [path]);
  return null;
}
