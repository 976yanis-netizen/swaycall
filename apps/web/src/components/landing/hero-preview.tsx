"use client";

import { useEffect, useState } from "react";
import {
  Captions,
  Ellipsis,
  Layers,
  LifeBuoy,
  MessageSquare,
  Mic,
  MonitorUp,
  Phone,
  Pin,
  Smile,
  Sparkles,
  UsersRound,
  Video,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/*
 * Aperçu du hero : une réunion en visio avec SwayCall en action.
 * Pastille « objection détectée » au-dessus, panneau SwayCall à droite avec la réplique suggérée.
 * Répliques d'exemple qui défilent ; aperçu étiqueté « illustratif ». Participants sans visage.
 */

const LINES = [
  {
    detected: "Objection détectée : le prix",
    kind: "Objection détectée",
    color: "var(--sg-objection)",
    say: "Je comprends. Si on met de côté le prix une seconde, est-ce que l'accompagnement répond **exactement** à ce que tu cherches ?",
    context: ["Prix", "Budget du trimestre", "Accompagnement"],
  },
  {
    detected: "Question à poser : l'historique",
    kind: "Question à poser",
    color: "var(--sg-question)",
    say: "Qu'est-ce qui **n'a pas marché** avec l'agence précédente, et qu'est-ce qui devrait être différent cette fois ?",
    context: ["Ancienne agence", "Attentes", "Délai"],
  },
  {
    detected: "Signal d'achat : le démarrage",
    kind: "Signal d'achat",
    color: "var(--sg-buying-signal)",
    say: "On peut lancer **dès la semaine prochaine**. Je t'envoie la proposition aujourd'hui pour caler le démarrage ?",
    context: ["Date de démarrage", "Proposition", "Décision"],
  },
];

const INTERVAL_MS = 4800;

/** Rend `**mot**` en gras, sans HTML. */
function Emphasis({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") ? (
          <strong key={i} className="font-extrabold text-brand-900">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

/** Petite onde sonore animée (barres). */
function Wave({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex h-3.5 items-center gap-[2px]", className)}>
      {[0.5, 0.9, 0.6, 1, 0.7, 0.45].map((h, i) => (
        <span key={i} className="sc-wave w-[2px] rounded-full bg-current" style={{ height: `${h * 100}%`, animationDelay: `${i * -0.15}s` }} />
      ))}
    </span>
  );
}

export function HeroPreview() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % LINES.length), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, []);

  const line = LINES[index];

  return (
    <figure className="relative mx-auto w-full max-w-[1080px] pb-4">
      {/* Pastille d'alerte au-dessus de la réunion */}
      <div className="relative z-20 flex justify-center">
        <div
          key={`pill-${index}`}
          className="sc-fade-up -mb-5 inline-flex items-center gap-2.5 rounded-full bg-white/80 py-1.5 pr-4 pl-1.5 text-[13px] font-semibold text-foreground shadow-[0_12px_40px_-8px_rgb(31_174_122/0.55)] ring-1 ring-white/70 backdrop-blur-xl sm:text-[14px]"
        >
          <span className="grid size-7 place-items-center rounded-full bg-brand-100 text-brand-700">
            <Sparkles className="size-3.5" />
          </span>
          <Wave className="text-brand-500" />
          {line.detected}
        </div>
      </div>

      {/* Fenêtre de réunion en verre sombre */}
      <div className="relative rounded-[26px] bg-[linear-gradient(180deg,rgb(30_44_38/0.9),rgb(12_20_17/0.95))] p-3 shadow-[0_50px_100px_-30px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.12)] ring-1 ring-white/12 backdrop-blur-xl sm:p-4">
        {/* Barre du haut */}
        <div className="flex items-center gap-3 px-2 pt-4 pb-3 text-white sm:pt-3">
          <span className="text-[13px] font-semibold">Rendez-vous prospect</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2 py-0.5 text-[11px] font-medium text-white/70 ring-1 ring-white/10">
            <span className="size-1.5 rounded-full bg-brand-400" />
            En direct
          </span>
          <span className="ml-auto flex items-center gap-3 text-white/60">
            <UsersRound className="size-4" />
            <MessageSquare className="size-4" />
          </span>
        </div>

        <div className="relative grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_340px]">
          {/* Participants : silhouettes neutres, le prospect parle */}
          {[
            { name: "Toi", speaking: false, hue: "from-[#22332c] via-[#17241f] to-[#0f1814]" },
            { name: "Prospect", speaking: true, hue: "from-[#2a3a33] via-[#1a2822] to-[#101a16]" },
          ].map((p) => (
            <div
              key={p.name}
              className={cn(
                "relative hidden aspect-[4/3.4] overflow-hidden rounded-[18px] bg-gradient-to-br sm:block",
                p.hue,
                p.speaking ? "ring-2 ring-brand-400/80 shadow-[0_0_40px_-6px_rgb(63_197_148/0.5)]" : "ring-1 ring-white/[0.07]",
              )}
            >
              <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_42%,rgb(255_255_255/0.06),transparent_70%)]" />
              <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
                <span className="size-[30%] min-w-16 rounded-full bg-white/[0.09] ring-1 ring-white/10" style={{ aspectRatio: "1" }} />
                <span className="mt-2 h-[34%] min-h-20 w-[62%] rounded-t-[999px] bg-white/[0.07] ring-1 ring-white/[0.08]" />
              </div>
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11.5px] font-medium text-white/90 backdrop-blur">
                {p.speaking && <Wave className="text-brand-300" />}
                {p.name}
              </span>
            </div>
          ))}

          {/* Panneau SwayCall */}
          <div className="relative z-10 rounded-[20px] bg-white p-4 sm:col-span-2 lg:col-span-1 text-foreground shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/60 backdrop-blur-xl lg:-my-8 lg:-mr-10">
            <div className="flex items-center gap-2">
              <LogoMark className="size-5" />
              <span className="text-[15px] font-extrabold tracking-[-0.02em]">SwayCall</span>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2 py-1 text-[11px] font-bold text-brand-700 ring-1 ring-brand-100">
                <span className="size-1.5 rounded-full bg-brand-500" />
                À l&apos;écoute
                <Wave className="text-brand-500" />
              </span>
            </div>

            <div key={`card-${index}`} className="sc-fade-up">
              <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: line.color }}>
                <span className="size-1.5 rounded-full" style={{ background: line.color }} />
                {line.kind}
              </p>
              <div className="mt-2 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
                <p className="inline-flex items-center gap-1.5 text-[12px] font-bold text-brand-700">
                  <Sparkles className="size-3.5" />À dire
                </p>
                <p className="mt-2 text-[15px] leading-snug font-medium text-foreground/85">
                  <Emphasis text={line.say} />
                </p>
              </div>

              <p className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-muted-foreground">
                <Layers className="size-3.5" />
                Contexte
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {line.context.map((c) => (
                  <span key={c} className="rounded-full bg-secondary px-2.5 py-1 text-[11.5px] font-semibold text-secondary-foreground">
                    {c}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-1.5 border-t border-border pt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-900 px-3 py-1.5 text-[12px] font-bold text-white">
                <LifeBuoy className="size-3.5" />
                Aide
              </span>
              <span className="grid size-7 place-items-center rounded-full bg-secondary text-muted-foreground">
                <Pin className="size-3.5" />
              </span>
            </div>
          </div>
        </div>

        {/* Commandes de la réunion */}
        <div className="mt-4 flex items-center justify-center gap-2 pb-1 sm:gap-2.5">
          {[Mic, Video, Captions, Smile, MonitorUp, Ellipsis].map((Icon, i) => (
            <span key={i} className={cn("size-10 place-items-center rounded-full bg-white/[0.08] text-white/80 ring-1 ring-white/10", i > 3 ? "hidden sm:grid" : "grid")}>
              <Icon className="size-4" />
            </span>
          ))}
          <span className="grid h-10 w-14 place-items-center rounded-full bg-[#e5484d] text-white">
            <Phone className="size-4 rotate-[135deg]" />
          </span>
        </div>
      </div>

      <figcaption className="mt-5 flex items-center justify-center gap-3 text-[12px] text-white/45">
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
