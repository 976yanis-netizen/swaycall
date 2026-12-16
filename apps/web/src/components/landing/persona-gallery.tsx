"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PORTRAITS, type PortraitKey } from "./scene-bits";
import { useT } from "./locale-context";

/*
 * Galerie « Pour qui » : cinq panneaux presque jointifs, un portrait 3D par profil,
 * le nom du métier posé en cartouche sur le bas du portrait, la phrase toujours lisible dessous.
 * Grand écran : 5 colonnes. Plus petit : défilement natif avec ancrage, la carte suivante dépasse.
 */

export type Persona = { title: string; text: string; portrait: PortraitKey; tint: string };

export function PersonaGallery({ personas }: { personas: Persona[] }) {
  const t = useT();
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  // Carte visible (mobile) : suit le défilement natif, au doigt comme aux flèches.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => {
      const card = el.querySelector("li");
      if (!card) return;
      const step = card.getBoundingClientRect().width + 6;
      setCurrent(Math.min(personas.length - 1, Math.max(0, Math.round(el.scrollLeft / step))));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [personas.length]);

  const scrollBy = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector("li");
    const step = card ? card.getBoundingClientRect().width + 6 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div className="relative">
      <ul
        ref={track}
        className="sc-noscrollbar -mx-2 flex snap-x snap-mandatory scroll-px-2 gap-2 overflow-x-auto px-2 pb-1 sm:-mx-3 sm:scroll-px-3 sm:px-3 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-1.5 lg:overflow-visible lg:px-0"
        aria-label={t("Profils", "Profiles")}
      >
        {personas.map((p) => (
          <li key={p.title} className="group w-[78%] max-w-[300px] shrink-0 snap-start sm:w-[40%] md:w-[31%] lg:w-auto lg:max-w-none">
            <div
              className="relative h-[376px] overflow-hidden rounded-[22px] ring-1 ring-black/[0.05] lg:h-[348px]"
              style={{ background: `linear-gradient(160deg, ${p.tint}, #ffffff 120%)` }}
            >
              {/* Sol du studio */}
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(to_top,rgb(0_0_0/0.05),transparent)]" />
              {/* eslint-disable-next-line @next/next/no-img-element -- portrait statique, dimensions fixées pour éviter les sauts de mise en page */}
              <img
                src={`${PORTRAITS[p.portrait]}.webp`}
                alt=""
                width={480}
                height={780}
                loading="lazy"
                decoding="async"
                className="absolute top-2 left-1/2 h-auto w-[118%] max-w-none -translate-x-1/2 transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-1"
              />
              <h3 className="absolute inset-x-[9%] bottom-4 flex min-h-[62px] items-center justify-center rounded-[14px] bg-[linear-gradient(180deg,#fff,#f6f8f7)] px-3 py-2 text-center text-[16px] leading-[1.25] font-extrabold tracking-[-0.02em] text-balance text-foreground shadow-[inset_0_1px_0_#fff,0_12px_26px_-12px_rgb(13_40_30/0.5)] ring-1 ring-black/[0.06]">
                {p.title}
              </h3>
            </div>
            <p className="mx-auto max-w-[190px] px-1 pt-4 text-center text-[13.5px] leading-relaxed text-muted-foreground lg:max-w-[210px]">
              {/* Trait d'union insécable : « e-commerce » ne se coupe pas en fin de ligne. */}
              {p.text.replace(/-/g, "\u2011")}
            </p>
          </li>
        ))}
      </ul>

      {/* Flèches accessibles et position, seulement quand la galerie défile */}
      <div className="mt-6 flex items-center justify-center gap-4 lg:hidden">
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          disabled={current === 0}
          aria-label={t("Profil précédent", "Previous profile")}
          className="grid size-11 place-items-center rounded-full bg-card text-foreground ring-1 ring-border transition-colors hover:bg-secondary disabled:opacity-40"
        >
          <ArrowLeft className="size-4" />
        </button>
        <span className="min-w-[44px] text-center text-[14px] font-bold tabular-nums" aria-live="polite">
          {current + 1} / {personas.length}
        </span>
        <button
          type="button"
          onClick={() => scrollBy(1)}
          disabled={current === personas.length - 1}
          aria-label={t("Profil suivant", "Next profile")}
          className="grid size-11 place-items-center rounded-full bg-card text-foreground ring-1 ring-border transition-colors hover:bg-secondary disabled:opacity-40"
        >
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
