"use client";

import { useEffect, useState } from "react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

const SLIDES = [
  {
    title: "Ne perds plus une vente par manque de répartie.",
    text: "Un copilote discret pendant tes rendez-vous Google Meet, qui te souffle les bons mots au bon moment.",
  },
  {
    title: "Chaque objection a sa réponse.",
    text: "Ton copilote s'appuie sur tes offres, ton activité et ta base de connaissances, pas sur des généralités.",
  },
  {
    title: "Prépare, vends, progresse.",
    text: "Prépare tes appels en deux minutes et retrouve après chaque rendez-vous la transcription et les suggestions.",
  },
];

const INTERVAL_MS = 6000;

/** Panneau de présentation (écran large uniquement) : messages qui défilent, sans fausse statistique. */
export function AuthShowcase() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused]);

  return (
    <aside
      className="relative hidden overflow-hidden rounded-[22px] bg-[#0d1512] text-white lg:flex lg:flex-col"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Lueur verte de la marque + trame légère */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_60%_at_20%_0%,rgb(31_174_122/0.38),transparent_65%),radial-gradient(70%_50%_at_100%_100%,rgb(95_227_201/0.12),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_30%_20%,black_10%,transparent_70%)]" />

      <div className="relative px-10 pt-8">
        <Logo onDark />
      </div>

      <div className="relative mt-auto flex flex-col items-center px-10 pb-14 text-center">
        <span className="grid size-[76px] place-items-center rounded-[22px] bg-white/[0.06] shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_20px_40px_rgb(0_0_0/0.35)] ring-1 ring-white/10 backdrop-blur">
          <LogoMark className="size-10 text-white" />
        </span>

        <div className="mt-8 grid w-full max-w-[420px]" aria-live="polite">
          {SLIDES.map((s, i) => (
            <div
              key={s.title}
              aria-hidden={i !== index}
              className={cn(
                "col-start-1 row-start-1 transition-all duration-500 ease-out",
                i === index ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
              )}
            >
              <h2 className="bg-[linear-gradient(90deg,#fff_55%,rgb(255_255_255/0.55))] bg-clip-text text-[28px] leading-[1.15] font-extrabold tracking-[-0.03em] text-balance text-transparent">
                {s.title}
              </h2>
              <p className="mt-4 text-[14.5px] leading-relaxed text-balance text-white/60">{s.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-9 flex items-center gap-2" role="tablist" aria-label="Messages">
          {SLIDES.map((s, i) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Message ${i + 1} sur ${SLIDES.length}`}
              onClick={() => setIndex(i)}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                i === index ? "w-6 bg-brand-400" : "w-1.5 bg-white/25 hover:bg-white/45",
              )}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
