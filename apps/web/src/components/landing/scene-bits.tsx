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

/** Onde sonore en barres. `fade` la fait se dissiper vers la droite. */
export function SoundWave({ bars = 9, className, fade = false }: { bars?: number; className?: string; fade?: boolean }) {
  const heights = [0.35, 0.7, 0.5, 0.95, 0.6, 0.85, 0.45, 0.75, 0.4, 0.65, 0.3, 0.55];
  return (
    <span aria-hidden="true" className={cn("inline-flex h-5 items-center gap-[3px]", className)}>
      {Array.from({ length: bars }, (_, i) => (
        <span
          key={i}
          className="sc-wave w-[3px] rounded-full bg-current"
          style={{
            height: `${heights[i % heights.length] * 100}%`,
            animationDelay: `${i * -0.13}s`,
            opacity: fade ? Math.max(0.12, 1 - i / bars) : undefined,
          }}
        />
      ))}
    </span>
  );
}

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
