"use client";

import { useEffect, useState } from "react";
import { LifeBuoy, Pause, Pin, UserRound } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/** Répliques d'exemple : l'aperçu est illustratif et étiqueté comme tel. */
const LINES = [
  {
    kind: "Objection détectée",
    color: "var(--sg-objection)",
    heard: "« C'est un peu au-dessus de notre budget… »",
    say: "Je comprends. Si on met de côté le prix une seconde, est-ce que l'accompagnement répond **exactement** à ce que tu cherches ?",
  },
  {
    kind: "Question à poser",
    color: "var(--sg-question)",
    heard: "« On a déjà essayé avec une autre agence. »",
    say: "Qu'est-ce qui **n'a pas marché** la dernière fois, et qu'est-ce qui devrait être différent cette fois-ci ?",
  },
  {
    kind: "Signal d'achat",
    color: "var(--sg-buying-signal)",
    heard: "« Et on pourrait démarrer quand ? »",
    say: "On peut lancer **dès la semaine prochaine**. Je t'envoie la proposition aujourd'hui pour qu'on cale le démarrage ?",
  },
];

const INTERVAL_MS = 4200;

/** Rend `**mot**` en gras, sans HTML. */
function Emphasis({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") ? (
          <strong key={i} className="rounded bg-brand-100 px-1 font-extrabold text-brand-900">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

/** Aperçu d'un rendez-vous en visio avec le prompteur SwayCall en haut de l'écran. */
export function HeroPreview() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % LINES.length), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, []);

  const line = LINES[index];

  return (
    <figure className="relative mx-auto w-full max-w-[1040px]">
      {/* Lueur derrière la fenêtre */}
      <div className="pointer-events-none absolute -inset-x-10 -top-10 bottom-0 rounded-[48px] bg-[radial-gradient(60%_60%_at_50%_30%,rgb(31_174_122/0.35),transparent_70%)] blur-2xl" />

      <div className="relative overflow-hidden rounded-[22px] bg-[#0a0f0d] shadow-[0_40px_80px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/10">
        {/* Barre de fenêtre */}
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="ml-3 h-6 flex-1 rounded-md bg-white/[0.05] px-3 text-[11.5px] leading-6 text-white/35">
            Rendez-vous en visio
          </span>
        </div>

        <div className="relative grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
          {/* Participants (silhouettes neutres, aucun visage) */}
          {[
            { name: "Prospect", tone: "from-[#1d2a25] to-[#111815]" },
            { name: "Toi", tone: "from-[#16241e] to-[#0e1512]" },
          ].map((p) => (
            <div
              key={p.name}
              className={cn("relative flex aspect-[16/10] items-end justify-center rounded-2xl pb-[12%] bg-gradient-to-br ring-1 ring-white/[0.06]", p.tone)}
            >
              <span className="grid size-16 place-items-center rounded-full bg-white/[0.07] text-white/45 ring-1 ring-white/10 sm:size-20">
                <UserRound className="size-7 sm:size-8" />
              </span>
              <span className="absolute bottom-3 left-3 rounded-md bg-black/40 px-2 py-0.5 text-[11.5px] font-medium text-white/80">{p.name}</span>
            </div>
          ))}

          {/* Prompteur SwayCall, ancré en haut */}
          <div className="absolute inset-x-3 top-3 sm:inset-x-[12%] sm:top-5">
            <div className="rounded-2xl bg-card p-3 shadow-[0_24px_60px_rgb(0_0_0/0.55)] ring-1 ring-black/5 sm:p-5">
              <div className="flex items-center gap-2">
                <LogoMark className="size-4" />
                <span className="text-[11.5px] font-bold tracking-[0.02em] text-foreground">SwayCall</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-semibold text-brand-700">
                  <span className="size-1.5 animate-pulse rounded-full bg-brand-400" />
                  À l&apos;écoute
                </span>
                <span className="ml-auto hidden items-center gap-1 sm:flex">
                  {[LifeBuoy, Pin, Pause].map((Icon, i) => (
                    <span key={i} className="grid size-6 place-items-center rounded-md bg-secondary text-muted-foreground">
                      <Icon className="size-3.5" />
                    </span>
                  ))}
                </span>
              </div>

              <div key={index} className="sc-fade-up mt-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: line.color }}>
                  <span className="size-1.5 rounded-full" style={{ background: line.color }} />
                  {line.kind}
                </span>
                <p className="mt-1 text-[11.5px] text-muted-foreground">Prospect : {line.heard}</p>
                <p className="mt-2 text-[15px] leading-snug font-bold tracking-[-0.015em] text-foreground sm:text-[20px]">
                  <span className="text-brand-500">« </span>
                  <Emphasis text={line.say} />
                  <span className="text-brand-500"> »</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <figcaption className="mt-4 flex items-center justify-center gap-3 text-[12px] text-white/45">
        <span>Aperçu illustratif, répliques d&apos;exemple</span>
        <span className="flex gap-1.5" aria-hidden="true">
          {LINES.map((l, i) => (
            <span key={l.kind} className={cn("h-1 rounded-full transition-all duration-300", i === index ? "w-5 bg-brand-400" : "w-1.5 bg-white/25")} />
          ))}
        </span>
      </figcaption>
    </figure>
  );
}
