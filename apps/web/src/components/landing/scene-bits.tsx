import { useId } from "react";
import { cn } from "@/lib/utils";

/*
 * Petites pièces de décor partagées par les scènes de la page d'accueil.
 * Fil conducteur fictif, le même partout : un devis pour la refonte d'un site.
 * Les sections qui les montrent portent la mention « Aperçu illustratif, données d'exemple ».
 */

export const STORY = {
  prospect: "Camille, boutique en ligne",
  offer: "Refonte du site + suivi 3 mois",
  goal: "Signer la refonte cette semaine",
  objection: "J'ai reçu un devis moins cher.",
  reply: "Qu'est-ce que cet autre devis inclut pour le suivi après la mise en ligne ?",
} as const;

/** Portraits 3D des profils (planche SwayCall découpée en 5 images, yeux alignés). */
export const PORTRAITS = {
  freelance: "/landing/personas/freelance",
  founder: "/landing/personas/fondateur-agence",
  provider: "/landing/personas/prestataire",
  consultant: "/landing/personas/consultant",
  trainer: "/landing/personas/formatrice",
} as const;
export type PortraitKey = keyof typeof PORTRAITS;

/** Fond de scène vert profond : lueur, grille qui s'estompe, grain (même univers que le hero). */
export function DeepGreen({ className, glow = "50% 0%" }: { className?: string; glow?: string }) {
  const grain = `dg-grain-${useId().replace(/:/g, "")}`;
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="absolute inset-0" style={{ background: `radial-gradient(70% 60% at ${glow}, rgb(31 174 122 / 0.32), transparent 70%)` }} />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-size-[28px_28px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,black_10%,transparent_75%)]" />
      <svg className="absolute inset-0 size-full opacity-[0.16] mix-blend-overlay">
        <filter id={grain}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${grain})`} />
      </svg>
    </div>
  );
}
