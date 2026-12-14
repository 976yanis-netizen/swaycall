import { useId } from "react";
import { LifeBuoy, Pin } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/*
 * Petites pièces de décor partagées par les scènes de la page d'accueil.
 * Fil conducteur fictif, le même partout : un devis pour la refonte d'un site.
 * Toutes les scènes sont étiquetées « Exemple » ou « Aperçu illustratif ».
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

/** Médaillon rond (tête seule), image dédiée et légère. */
export function Medallion({ who, className }: { who: PortraitKey; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- petite image statique, pas besoin de l'optimiseur
    <img
      src={`${PORTRAITS[who]}-avatar.webp`}
      alt=""
      width={96}
      height={96}
      loading="lazy"
      decoding="async"
      className={cn("shrink-0 rounded-full object-cover ring-2 ring-card", className)}
    />
  );
}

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

/** Étiquette « Exemple » posée dans un coin de scène. */
export function ExampleTag({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <span
      className={cn(
        "absolute z-20 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-[0.06em] uppercase",
        dark ? "bg-white/[0.08] text-white/60 ring-1 ring-white/10" : "bg-card text-muted-foreground ring-1 ring-border",
        className ?? "top-4 right-4",
      )}
    >
      Exemple
    </span>
  );
}

/** Réplique « À dire » du prompteur, en carte blanche (copie du prompteur de l'extension). */
export function SayCard({
  hint,
  text,
  className,
  size = "md",
}: {
  hint: string;
  text: React.ReactNode;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div className={cn("rounded-[18px] bg-white p-4 text-left text-[#1c2420] shadow-[0_24px_50px_-18px_rgb(0_0_0/0.55)] ring-1 ring-black/5", className)}>
      <p className="flex items-center gap-1.5 text-[11.5px]">
        <span className="size-2 shrink-0 rounded-full" style={{ background: "var(--sg-question)" }} />
        <span className="font-bold" style={{ color: "var(--sg-question)" }}>
          À dire
        </span>
        <span className="truncate text-black/45">· {hint}</span>
        <Pin className="ml-auto size-3.5 shrink-0 text-black/30" />
      </p>
      <p className={cn("mt-1.5 font-semibold tracking-[-0.01em]", size === "md" ? "text-[16px] sm:text-[17px]" : "text-[14px]", "leading-[1.35]")}>
        <span className="text-brand-500">« </span>
        {text}
        <span className="text-brand-500"> »</span>
      </p>
    </div>
  );
}

/** Barre du prompteur (logo, état, bouton Aide). */
export function PrompterBar({ className, glowHelp = false }: { className?: string; glowHelp?: boolean }) {
  return (
    <div className={cn("inline-flex items-center gap-1 rounded-full bg-white/95 py-1 pr-1.5 pl-2 text-[#1c2420] shadow-[0_10px_30px_-10px_rgb(0_0_0/0.5)] ring-1 ring-black/5", className)}>
      <LogoMark className="size-4" />
      <span className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold whitespace-nowrap text-brand-700 ring-1 ring-brand-100">
        <span className="size-1.5 rounded-full bg-brand-500" />
        À l&apos;écoute
      </span>
      <span
        className={cn(
          "ml-1 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 ring-1 ring-brand-200",
          glowHelp && "shadow-[0_0_24px_2px_rgb(63_197_148/0.65)]",
        )}
      >
        <LifeBuoy className="size-3" />
        Aide
      </span>
    </div>
  );
}

/** Mot souligné vert, comme dans le prompteur. */
export function Mark({ children }: { children: React.ReactNode }) {
  return <strong className="font-extrabold underline decoration-brand-300 decoration-[3px] underline-offset-[4px]">{children}</strong>;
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
