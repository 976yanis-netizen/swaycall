"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { clickEventFor, EVENTS } from "@/lib/analytics-events";
import { track } from "./analytics";

/**
 * Mesure d'audience d'une page publique : une page vue au montage, puis les clics sur les liens et
 * sur les éléments marqués `data-track`. L'emplacement du clic vient de l'ancêtre `data-zone` le plus proche.
 * À ne poser que sur les pages publiques : rien n'est mesuré dans l'espace connecté ni pendant les appels.
 * `disabled` (visiteur déjà connecté) coupe tout, pour ne pas compter l'équipe et les clients.
 */
export function PublicAnalytics({ disabled = false }: { disabled?: boolean }) {
  const pathname = usePathname();

  useEffect(() => {
    if (disabled) return;
    track(EVENTS.pageVue);

    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target.closest<HTMLElement>("a[href], [data-track]") : null;
      if (!target) return;
      const found = clickEventFor(target.getAttribute("href") ?? "", pathname, target.dataset.track);
      if (!found) return;
      const zone = target.closest<HTMLElement>("[data-zone]")?.dataset.zone ?? "page";
      track(found.event, { ...found.props, emplacement: zone, page: pathname });
    };
    // Phase de capture : le clic est noté même si la navigation démonte la page juste après.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [disabled, pathname]);

  return null;
}
