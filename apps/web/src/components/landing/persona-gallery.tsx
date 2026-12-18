"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PORTRAITS, type PortraitKey } from "./scene-bits";
import { useT } from "./locale-context";

export type Persona = { title: string; text: string; href?: string; portrait: PortraitKey; tint: string };

export function PersonaGallery({ personas }: { personas: Persona[] }) {
  const t = useT();
  const track = useRef<HTMLUListElement>(null);
  const [range, setRange] = useState({ first: 1, last: 1 });

  // Compter les portraits entièrement visibles, y compris à la dernière butée sur tablette.
  useEffect(() => {
    const list = track.current;
    if (!list) return;
    const measure = () => {
      const bounds = list.getBoundingClientRect();
      let first = 0, last = 0;
      Array.from(list.children).forEach((item, index) => {
        const card = item.getBoundingClientRect();
        if (card.left >= bounds.left - 1 && card.right <= bounds.right + 1) {
          if (!first) first = index + 1;
          last = index + 1;
        }
      });
      if (first) setRange(prev => prev.first === first && prev.last === last ? prev : { first, last });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    list.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", measure);
    };
  }, [personas.length]);

  const scrollBy = (dir: 1 | -1) => {
    const list = track.current;
    const [first, second] = list?.children ?? [];
    if (!list || !first || !second) return;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    list.scrollBy({ left: dir * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div>
      <ul
        ref={track}
        className="sc-noscrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto lg:grid lg:grid-cols-5 lg:overflow-visible xl:gap-4"
        aria-label={t("Profils", "Profiles")}
      >
        {personas.map((p) => (
          <li key={p.title} className="group w-[80%] max-w-[272px] min-w-0 shrink-0 snap-start sm:w-[39%] md:w-[31%] lg:w-auto lg:max-w-none">
            <div
              className="relative isolate aspect-[5/7] overflow-hidden rounded-[var(--mk-card)] bg-[radial-gradient(ellipse_at_55%_25%,#ffffffb0,transparent_72%)] ring-1 ring-black/[0.05] ring-inset"
              style={{ backgroundColor: p.tint }}
            >
              <Image
                src={PORTRAITS[p.portrait] + ".webp"}
                alt=""
                width={480}
                height={780}
                unoptimized
                className="absolute top-[2%] left-1/2 h-auto w-[116%] max-w-none -translate-x-1/2 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover:-translate-y-1"
              />
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-black/20" />
              <h3 className="absolute inset-x-3 bottom-3 flex min-h-15 items-center rounded-[var(--mk-control)] bg-white/95 px-3 py-2 text-[14px] leading-[1.3] font-bold tracking-[-0.015em] text-foreground shadow-[0_6px_18px_-8px_#0c201947] ring-1 ring-black/[0.06] backdrop-blur-md xl:text-[15px]">
                {p.href ? (
                  <a href={p.href} className="flex w-full items-center justify-between gap-1 after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                    <span>{p.title}</span>
                    <ArrowRight className="size-4 shrink-0 text-brand-700 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
                  </a>
                ) : p.title}
              </h3>
            </div>
            <p className="mt-4 text-[14px] leading-relaxed text-pretty text-[var(--mk-muted)]">
              {p.text.replace(/-/g, "\u2011")}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-center justify-center gap-4 lg:hidden">
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          disabled={range.first === 1}
          aria-label={t("Profil précédent", "Previous profile")}
          className="grid size-11 place-items-center rounded-full bg-card text-foreground ring-1 ring-border transition-colors hover:bg-secondary disabled:opacity-40"
        >
          <ArrowLeft className="size-4" />
        </button>
        <span className="min-w-[64px] text-center text-[14px] font-bold tabular-nums" aria-live="polite">
          {range.first}{range.last > range.first && "–" + range.last} / {personas.length}
        </span>
        <button
          type="button"
          onClick={() => scrollBy(1)}
          disabled={range.last === personas.length}
          aria-label={t("Profil suivant", "Next profile")}
          className="grid size-11 place-items-center rounded-full bg-card text-foreground ring-1 ring-border transition-colors hover:bg-secondary disabled:opacity-40"
        >
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
