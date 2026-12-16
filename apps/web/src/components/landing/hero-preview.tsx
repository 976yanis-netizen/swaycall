"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Ellipsis,
  Hand,
  Info,
  LayoutPanelLeft,
  LifeBuoy,
  Lock,
  MessageSquare,
  Mic,
  MonitorSpeaker,
  MonitorUp,
  Pause,
  Phone,
  Pin,
  RotateCw,
  Smile,
  Sparkles,
  Square,
  UsersRound,
  Video,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import type { T } from "./i18n";
import { useT } from "./locale-context";

/*
 * Aperçu du hero : un vrai rendez-vous en visio, avec l'extension SwayCall telle qu'elle s'affiche
 * (prompteur en haut de la réunion + panneau latéral avec la transcription).
 * Posé dans un cadre en verre qui file sous le bord du hero. Répliques d'exemple qui défilent,
 * aperçu étiqueté « illustratif ». Participants sans visage, pas de logo de visio, pas de chrono.
 */

type Line = {
  kind: string;
  color: string;
  hint: string;
  say: string;
  /** Ce que vient de dire le prospect (déclencheur de la suggestion). */
  prospect: string;
  /** Ce que tu avais dit juste avant. */
  you: string;
};

const lines = (t: T): Line[] => [
  {
    kind: "Objection",
    color: "var(--sg-objection)",
    hint: t("Recentrer sur la valeur", "Refocus on value"),
    say: t(
      "Je comprends. Si on met le prix de côté une seconde, est-ce que l'accompagnement répond **exactement** à ce que tu cherches ?",
      "I understand. Setting price aside for a second, does the program match **exactly** what you're looking for?",
    ),
    you: t("L'accompagnement dure trois mois, avec un point chaque semaine.", "The program runs for three months, with a check-in every week."),
    prospect: t("C'est intéressant, mais c'est trop cher pour nous en ce moment.", "It sounds interesting, but it's too expensive for us right now."),
  },
  {
    kind: "Question",
    color: "var(--sg-question)",
    hint: t("Comprendre l'historique", "Understand the history"),
    say: t(
      "Qu'est-ce qui **n'a pas marché** avec l'agence précédente, et qu'est-ce qui devrait changer cette fois ?",
      "What **didn't work** with the previous agency, and what should be different this time?",
    ),
    you: t("Vous avez déjà travaillé avec quelqu'un sur ce sujet ?", "Have you worked with anyone on this before?"),
    prospect: t("Oui, une agence l'an dernier, mais on n'a pas eu les résultats attendus.", "Yes, an agency last year, but we didn't get the results we expected."),
  },
  {
    kind: t("Signal d'achat", "Buying signal"),
    color: "var(--sg-buying-signal)",
    hint: t("Proposer la suite", "Propose next steps"),
    say: t(
      "On peut lancer **dès la semaine prochaine**. Je t'envoie la proposition aujourd'hui pour caler le démarrage ?",
      "We can start **as early as next week**. Shall I send you the proposal today to lock in the kickoff?",
    ),
    you: t("Le cadrage prend une semaine, ensuite on déroule le plan ensemble.", "Scoping takes a week, then we roll out the plan together."),
    prospect: t("Et si on part là-dessus, on pourrait commencer quand ?", "And if we go ahead, when could we start?"),
  },
];

/** Début de l'échange, avant la première suggestion. */
const intro = (t: T) => [
  { who: "prospect", text: t("On cherche à structurer notre acquisition, aujourd'hui tout passe par le bouche-à-oreille.", "We're looking to structure our acquisition; right now everything comes from word of mouth.") },
  { who: "you", text: t("D'accord. Qu'est-ce qui vous bloque le plus pour aller chercher de nouveaux clients ?", "Got it. What's holding you back the most from finding new clients?") },
  { who: "prospect", text: t("Le temps, surtout. Personne ne s'en occupe vraiment en interne.", "Time, mostly. Nobody really owns it internally.") },
];

const LINE_COUNT = 3;

const INTERVAL_MS = 5200;

/** Rend `**mot**` en gras souligné vert, comme dans le prompteur de l'extension. */
function Emphasis({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") ? (
          <strong key={i} className="font-extrabold underline decoration-brand-300 decoration-[3px] underline-offset-[5px]">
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

function Sep() {
  return <span className="mx-0.5 h-5 w-px bg-black/10" />;
}

/* --- Prompteur (copie du mode prompteur de l'extension) ------------------------ */

function Prompter({ line, index }: { line: Line; index: number }) {
  const t = useT();
  return (
    <div className="absolute top-3 left-1/2 z-20 flex w-[min(600px,calc(100%-24px))] -translate-x-1/2 flex-col items-center gap-2 sm:top-4">
      <div className="flex items-center gap-1 rounded-full bg-white/95 py-1 pr-1.5 pl-2 text-[#1c2420] shadow-[0_10px_30px_-10px_rgb(0_0_0/0.5)] ring-1 ring-black/5 backdrop-blur">
        <span className="grid size-7 place-items-center">
          <LogoMark className="size-[17px]" />
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap text-brand-700 ring-1 ring-brand-100">
          <span className="size-1.5 rounded-full bg-brand-500" />
          {t("À l'écoute", "Listening")}
        </span>
        <Sep />
        <span className="hidden size-7 place-items-center text-black/50 sm:grid">
          <ChevronLeft className="size-4" />
        </span>
        <span className="min-w-[30px] text-center text-[12px] font-semibold text-black/55 tabular-nums">{index + 1}/3</span>
        <span className="hidden size-7 place-items-center text-black/25 sm:grid">
          <ChevronRight className="size-4" />
        </span>
        <Sep />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[12px] font-bold text-brand-700 ring-1 ring-brand-200">
          <LifeBuoy className="size-3.5" />
          {t("Aide", "Help")}
        </span>
        <span className="hidden size-7 place-items-center text-black/60 sm:grid">
          <Pause className="size-4" />
        </span>
        <span className="hidden sm:contents">
          <Sep />
        </span>
        <span className="grid size-7 place-items-center text-black/60">
          <ChevronUp className="size-4" />
        </span>
        <span className="hidden size-7 place-items-center text-black/60 sm:grid">
          <LayoutPanelLeft className="size-4" />
        </span>
        <span className="grid size-7 place-items-center text-black/60">
          <X className="size-4" />
        </span>
      </div>

      <article key={index} className="sc-fade-up w-full rounded-[18px] bg-white px-4 pt-3.5 pb-3 text-left text-[#1c2420] shadow-[0_24px_50px_-18px_rgb(0_0_0/0.6)] ring-1 ring-black/5 sm:px-5">
        <header className="flex items-center gap-2 text-[12px]">
          <span className="size-2 shrink-0 rounded-full" style={{ background: line.color }} />
          <span className="font-bold" style={{ color: line.color }}>
            {t("À dire", "Say")}
          </span>
          <span className="truncate text-black/45">· {line.hint}</span>
          <Pin className="ml-auto size-3.5 shrink-0 text-black/35" />
        </header>
        <p className="mt-2 text-[16px] leading-[1.4] font-semibold tracking-[-0.01em] sm:text-[19px]">
          <span className="text-brand-500">{t("« ", "“")}</span>
          <Emphasis text={line.say} />
          <span className="text-brand-500">{t(" »", "”")}</span>
        </p>
        <p className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-black/45">
          {t("Détails", "Details")} <ChevronDown className="size-3.5" />
        </p>
      </article>
    </div>
  );
}

/* --- Panneau latéral (copie du panneau de l'extension) ------------------------- */

function SidePanel({ index }: { index: number }) {
  const t = useT();
  // Les échanges s'accumulent : on garde les derniers messages.
  const segments = [
    ...intro(t),
    ...lines(t)
      .slice(0, index + 1)
      .flatMap((l) => [
        { who: "you", text: l.you },
        { who: "prospect", text: l.prospect },
      ]),
  ].slice(-5);

  return (
    <aside className="hidden min-h-0 flex-col bg-white text-[#1c2420] lg:flex">
      <div className="flex items-center gap-2 border-b border-black/[0.06] px-4 py-3">
        <LogoMark className="size-[18px]" />
        <span className="text-[15px] font-extrabold tracking-[-0.02em]">SwayCall</span>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2 py-1 text-[11px] font-bold text-brand-700 ring-1 ring-brand-100">
          <span className="size-1.5 rounded-full bg-brand-500" />
          {t("À l'écoute", "Listening")}
          <Wave className="text-brand-500" />
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 px-4 pt-3">
        {[
          { label: t("Micro", "Mic"), icon: Mic },
          { label: t("Onglet", "Tab"), icon: MonitorSpeaker },
        ].map(({ label, icon: Icon }) => (
          <span key={label} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11.5px] font-semibold text-brand-700 ring-1 ring-brand-100">
            <Icon className="size-3.5" />
            {label}
            <span className="size-1.5 rounded-full bg-brand-500" />
          </span>
        ))}
      </div>
      <p className="flex items-center gap-1.5 px-4 pt-2.5 text-[12px] text-black/50">
        <Sparkles className="size-3.5 text-brand-600" />
        {t("Copilote de closing · Accompagnement 3 mois", "Closing copilot · 3-month program")}
      </p>

      <div className="mx-4 mt-3 grid grid-cols-2 gap-1 rounded-full bg-[#eef3f0] p-1 text-[12.5px] font-semibold">
        <span className="rounded-full py-1.5 text-center text-black/50">Suggestions ({index + 1})</span>
        <span className="rounded-full bg-white py-1.5 text-center shadow-sm">{t("Transcription", "Transcript")}</span>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden px-4 pt-3">
        <div className="flex flex-col justify-end gap-2.5">
          {segments.map((s, i) => (
            <div
              key={`${index}-${i}`}
              className={cn(
                "rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed",
                s.who === "you" ? "ml-6 bg-brand-50/70" : "mr-6 bg-white shadow-[0_4px_16px_-6px_rgb(0_0_0/0.15)] ring-1 ring-black/[0.05]",
                i === segments.length - 1 && "sc-fade-up",
              )}
            >
              <p className="text-[11px] font-bold text-black/45">{s.who === "you" ? t("Toi", "You") : "Prospect"}</p>
              <p className="mt-0.5 text-black/80">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white" />
      </div>

      <div className="flex items-center gap-2 border-t border-black/[0.06] px-4 py-3 text-[12.5px] font-semibold">
        <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 ring-1 ring-black/10">
          <Pause className="size-3.5" /> Pause
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 ring-1 ring-black/10">
          <LifeBuoy className="size-3.5" /> {t("Aide", "Help")}
        </span>
        <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#c42b3f] px-3 py-2 text-white">
          <Square className="size-3 fill-current" /> {t("Terminer", "End")}
        </span>
      </div>
    </aside>
  );
}

/* --- Aperçu complet --------------------------------------------------------------- */

export function HeroPreview() {
  const t = useT();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % LINE_COUNT), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, []);

  const line = lines(t)[index];

  // Léger effet de parallaxe au défilement (comme le modèle de référence).
  const parallax = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (parallax.current) parallax.current.style.transform = `translateY(${-Math.min(window.scrollY, 1200) * 0.078}px)`;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <figure ref={parallax} className="relative mx-auto w-full">
      {/* Cadre en verre, qui file sous le bord du hero */}
      <div className="rounded-[26px] bg-white/[0.06] p-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_-20px_80px_-30px_rgb(63_197_148/0.5)] ring-1 ring-white/20 backdrop-blur-md sm:rounded-[30px] sm:p-3">
        <div className="overflow-hidden rounded-[18px] bg-[#f1f4f2]">
          {/* Barre du navigateur */}
          <div className="flex items-center gap-3 border-b border-black/[0.06] px-3 py-2.5 sm:px-4">
            <span className="hidden gap-1.5 sm:flex" aria-hidden="true">
              <span className="size-3 rounded-full bg-[#ff5f57]" />
              <span className="size-3 rounded-full bg-[#febc2e]" />
              <span className="size-3 rounded-full bg-[#28c840]" />
            </span>
            <span className="hidden items-center gap-3 text-black/40 sm:flex" aria-hidden="true">
              <ChevronLeft className="size-4" />
              <RotateCw className="size-3.5" />
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[12.5px] text-black/55 ring-1 ring-black/[0.06]">
              <Lock className="size-3 shrink-0" />
              <span className="truncate">{t("Rendez-vous découverte · visio", "Discovery call · video")}</span>
            </span>
            <span className="hidden items-center gap-1.5 rounded-full bg-brand-50 px-2 py-1 ring-1 ring-brand-100 sm:inline-flex">
              <LogoMark className="size-3.5" />
            </span>
            <span className="shrink-0 rounded-full bg-black/[0.05] px-2.5 py-1 text-[11px] font-semibold text-black/50">{t("Aperçu illustratif", "Illustrative preview")}</span>
          </div>

          {/* Réunion + panneau SwayCall */}
          <div className="grid h-[515px] lg:grid-cols-[1fr_340px]">
            <div className="relative flex min-h-0 flex-col bg-[#121714] p-2.5 sm:p-3">
              {/* Haut de la réunion */}
              <div className="hidden items-center gap-2 px-1.5 pt-1 pb-2.5 text-white/85 sm:flex">
                <span className="text-[13px] font-semibold">{t("Rendez-vous découverte", "Discovery call")}</span>
                <Info className="size-3.5 text-white/50" />
                <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-2.5 py-1 text-[11.5px] font-semibold">
                  <UsersRound className="size-3.5" /> 2
                </span>
              </div>

              {/* Scène : le prospect parle, ta vignette en bas à droite */}
              <div className="relative min-h-0 flex-1 overflow-hidden rounded-[16px] bg-[radial-gradient(70%_70%_at_50%_55%,#1d5a43,#0e2c21_75%)] ring-2 ring-brand-400/70">
                <Prompter line={line} index={index} />

                <div className="absolute inset-x-0 top-[262px] flex justify-center sm:top-[232px]">
                  <span className="relative grid size-20 place-items-center rounded-full bg-brand-600 text-[34px] font-semibold text-white sm:size-28 sm:text-[46px]">
                    <span className="absolute -inset-2.5 animate-pulse rounded-full ring-4 ring-brand-300/30 motion-reduce:animate-none" />P
                  </span>
                </div>
                <span className="absolute top-3 right-3 hidden size-8 place-items-center rounded-full bg-brand-500 text-white sm:grid">
                  <Wave />
                </span>
                <span className="absolute bottom-3 left-3.5 text-[13px] font-semibold text-white">Prospect</span>

                <div className="absolute right-3 bottom-3 hidden aspect-video w-[22%] min-w-[120px] overflow-hidden rounded-xl bg-[#26302b] ring-1 ring-white/10 sm:block">
                  <span className="absolute inset-0 m-auto grid size-11 place-items-center rounded-full bg-[#3b4a43] text-[18px] font-semibold text-white/90">{t("T", "Y")}</span>
                  <span className="absolute bottom-1.5 left-2 text-[11px] font-medium text-white/85">{t("Toi", "You")}</span>
                </div>
              </div>

              {/* Commandes de la réunion */}
              <div className="flex items-center justify-center gap-2 pt-3 pb-0.5">
                {[Mic, Video, MonitorUp, Smile, Hand, Ellipsis].map((Icon, i) => (
                  <span key={i} className={cn("size-9 place-items-center rounded-full bg-white/[0.09] text-white/85 sm:size-10", i > 2 && i < 5 ? "hidden sm:grid" : "grid")}>
                    <Icon className="size-4" />
                  </span>
                ))}
                <span className="grid h-9 w-14 place-items-center rounded-full bg-[#e5484d] text-white sm:h-10">
                  <Phone className="size-4 rotate-[135deg]" />
                </span>
                <span className="absolute right-5 bottom-5 hidden items-center gap-2 text-white/70 xl:flex">
                  <MessageSquare className="size-4" />
                </span>
              </div>
            </div>

            <SidePanel index={index} />
          </div>
        </div>
      </div>
    </figure>
  );
}
