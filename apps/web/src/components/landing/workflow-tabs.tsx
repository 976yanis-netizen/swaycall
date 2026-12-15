"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  BarChart3,
  Briefcase,
  CalendarCheck,
  Check,
  CircleHelp,
  GraduationCap,
  MessageSquareQuote,
  Sparkles,
  Target,
  TrendingUp,
  UserRoundCheck,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { DeepGreen, Mark, PrompterBar, SayCard, SoundWave, STORY } from "./scene-bits";

/*
 * Onglets minutés au-dessus d'une grande fenêtre produit recadrée, dans une scène vert profond
 * (même univers que le hero). Un élément propre à chaque pilier flotte au premier plan.
 * Chaque onglet = un pilier du produit. La barre se remplit, puis l'onglet suivant s'affiche.
 * Pause au survol ; pas de défilement automatique si les animations sont réduites.
 */

const DURATION_MS = 6500;

type PillarKey = "prepare" | "convince" | "analyze" | "grow";

const PILLARS: { key: PillarKey; label: string; title: string; text: string; status?: string }[] = [
  {
    key: "prepare",
    label: "Préparer",
    title: "Arrive en sachant exactement quoi dire.",
    text: "Centralise tes offres, tes arguments et tes réponses aux objections. Tout est prêt avant même de lancer l'appel.",
  },
  {
    key: "convince",
    label: "Convaincre",
    title: "Trouve les bons mots, pile au bon moment.",
    text: "Une objection tombe ? La réplique à dire s'affiche en haut de ta réunion, en direct. Ton prospect ne voit rien.",
  },
  {
    key: "analyze",
    label: "Analyser",
    title: "Revois chaque appel, sans rien rater.",
    text: "Transcription complète et suggestions reçues, appel par appel. Les analyses de performance arrivent bientôt.",
    status: "En partie disponible",
  },
  {
    key: "grow",
    label: "Progresser",
    title: "Deviens meilleur à chaque rendez-vous.",
    text: "Un coaching personnalisé tiré de tes propres appels, puis des simulations de rendez-vous. C'est la suite.",
    status: "Bientôt disponible",
  },
];

const REDUCED = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(REDUCED);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

export function WorkflowTabs() {
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const auto = !useReducedMotion();
  const startRef = useRef(0);
  const elapsedRef = useRef(0);

  // Boucle d'animation : avance la barre de l'onglet actif, passe au suivant à la fin.
  useEffect(() => {
    if (!auto || paused) return;
    let raf = 0;
    startRef.current = performance.now() - elapsedRef.current;
    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      elapsedRef.current = elapsed;
      if (elapsed >= DURATION_MS) {
        elapsedRef.current = 0;
        setProgress(0);
        setActive((i) => (i + 1) % PILLARS.length);
        return;
      }
      setProgress(elapsed / DURATION_MS);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, paused, auto]);

  const select = (i: number) => {
    elapsedRef.current = 0;
    setProgress(0);
    setActive(i);
  };

  const pillar = PILLARS[active];

  // Flèches gauche / droite entre les onglets (motif d'onglets ARIA).
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (active + (e.key === "ArrowRight" ? 1 : PILLARS.length - 1)) % PILLARS.length;
    select(next);
    document.getElementById(`pilier-${PILLARS[next].key}`)?.focus();
  };

  return (
    <div
      className="relative overflow-hidden rounded-[28px] bg-[#06100c] text-white sm:rounded-[36px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <DeepGreen glow="80% 100%" />

      <div className="relative px-4 pt-6 sm:px-10 sm:pt-10">
        {/* Onglets */}
        <div role="tablist" aria-label="Les piliers de SwayCall" onKeyDown={onKey} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PILLARS.map((p, i) => {
            const on = i === active;
            return (
              <button
                key={p.key}
                type="button"
                role="tab"
                id={`pilier-${p.key}`}
                aria-selected={on}
                aria-controls="pilier-panneau"
                tabIndex={on ? 0 : -1}
                onClick={() => select(i)}
                className={cn(
                  "group relative overflow-hidden rounded-2xl px-4 pt-3 pb-4 text-left backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300",
                  on ? "bg-white/90 text-brand-900 shadow-[0_12px_30px_-12px_rgb(0_0_0/0.45)]" : "bg-white/[0.05] text-white/85 ring-1 ring-white/10 hover:bg-white/[0.09]",
                )}
              >
                <span className={cn("text-[11px] font-bold tabular-nums", on ? "text-brand-600" : "text-white/55")}>0{i + 1}</span>
                <span className="mt-0.5 block text-[15px] font-extrabold tracking-[-0.02em]">{p.label}</span>
                <span className={cn("absolute inset-x-4 bottom-2 h-[3px] overflow-hidden rounded-full", on ? "bg-brand-100" : "bg-white/15")}>
                  <span className="block h-full rounded-full bg-brand-500" style={{ width: on ? `${auto ? progress * 100 : 100}%` : "0%" }} />
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid items-end gap-8 lg:mt-10 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-10">
          {/* Texte du pilier */}
          <div key={pillar.key} className="sc-fade-up self-center lg:pb-16">
            {pillar.status && (
              <span className="mb-3 inline-block rounded-full bg-white/[0.07] px-3 py-1 text-[11.5px] font-bold text-white/85 ring-1 ring-white/15 backdrop-blur">
                {pillar.status}
              </span>
            )}
            <h3 className="text-[24px] leading-[1.12] font-extrabold tracking-[-0.035em] text-balance sm:text-[32px]">{pillar.title}</h3>
            <p className="mt-3 max-w-[440px] text-[15px] leading-relaxed text-white/70">{pillar.text}</p>
            <p className="mt-6 text-[11.5px] text-white/45">Aperçu illustratif, données d&apos;exemple</p>
          </div>

          {/* Grande fenêtre recadrée : le bord droit et le bas s'effacent, un élément flotte devant */}
          <div id="pilier-panneau" role="tabpanel" aria-labelledby={`pilier-${pillar.key}`} className="relative -mr-12 sm:-mr-24">
            <ProductWindow active={pillar.key} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Fenêtre de l'espace SwayCall (cadre noir, barre latérale, panneau clair), recadrée et fondue sur ses bords. */
function ProductWindow({ active }: { active: PillarKey }) {
  const nav = [
    { key: "prepare", icon: CalendarCheck },
    { key: "convince", icon: MessageSquareQuote },
    { key: "analyze", icon: BarChart3 },
    { key: "grow", icon: GraduationCap },
  ] as const;
  return (
    <div className="relative h-[400px] sm:h-[440px]">
      {/* Cadre blanc façon fenêtre macOS, comme dans la hero : il déborde à droite et en bas */}
      <div className="absolute inset-0 flex flex-col overflow-hidden rounded-tl-[22px] bg-white/95 p-1.5 pb-0 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.7)] sm:rounded-tl-[26px]">
        <div className="flex shrink-0 items-center gap-1.5 px-2.5 py-2">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 h-5 max-w-[320px] flex-1 rounded-full bg-[#f1f4f2]" />
        </div>
        <div className="flex min-h-0 flex-1 gap-1.5 rounded-tl-[16px] bg-sidebar p-1.5 pb-0">
          <div className="hidden w-14 shrink-0 flex-col items-center gap-2 py-3 sm:flex">
            <LogoMark className="mb-2 size-6 text-white" />
            {nav.map((n) => (
              <span
                key={n.key}
                className={cn("grid size-9 place-items-center rounded-xl transition-colors", n.key === active ? "bg-sidebar-accent text-white" : "text-sidebar-muted")}
              >
                <n.icon className="size-4" />
              </span>
            ))}
          </div>
          <div className="flex-1 overflow-hidden rounded-t-[16px] bg-background p-4 text-foreground sm:p-6">
            <div key={active} className="sc-fade-up h-full">
              {active === "prepare" && <PrepareView />}
              {active === "convince" && <ConvinceView />}
              {active === "analyze" && <AnalyzeView />}
              {active === "grow" && <GrowView />}
            </div>
          </div>
        </div>
      </div>
      {/* Élément au premier plan, propre à chaque pilier */}
      <div key={`f-${active}`} className="sc-fade-up absolute bottom-6 left-3 z-10 w-[min(330px,calc(100%-24px))] sm:-left-8">
        {active === "prepare" && <PrepareFloat />}
        {active === "convince" && <ConvinceFloat />}
        {active === "analyze" && <AnalyzeFloat />}
        {active === "grow" && <GrowFloat />}
      </div>
    </div>
  );
}

/* --- Préparer : fiche objectif, offre et objections ---------------------------------- */

function PrepareView() {
  return (
    <div className="max-w-[560px]">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-lg bg-brand-900 text-white">
          <CalendarCheck className="size-4" />
        </span>
        <p className="text-[14px] font-bold">Préparation · Refonte du site</p>
        <span className="ml-auto rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 ring-1 ring-brand-100">Prête</span>
      </div>
      <dl className="mt-4 grid gap-2 sm:grid-cols-3">
        {[
          { icon: UserRoundCheck, k: "Prospect", v: STORY.prospect },
          { icon: Target, k: "Objectif", v: STORY.goal },
          { icon: Briefcase, k: "Offre", v: STORY.offer },
        ].map((r) => (
          <div key={r.k} className="rounded-xl bg-card px-3 py-2.5 ring-1 ring-border">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
              <r.icon className="size-3.5 text-brand-600" />
              {r.k}
            </dt>
            <dd className="mt-0.5 text-[12.5px] leading-snug font-semibold">{r.v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-[12px] font-bold text-muted-foreground">Objections préparées</p>
      <ul className="mt-2 grid gap-2">
        {[
          { o: `« ${STORY.objection} »`, r: "Fais comparer le suivi, pas seulement le prix." },
          { o: "« Je dois en parler à mon associé. »", r: "Propose un appel à trois cette semaine." },
          { o: "« On verra après les fêtes. »", r: "Montre ce que coûte l'attente." },
        ].map((x) => (
          <li key={x.o} className="rounded-xl bg-card px-3 py-2.5 ring-1 ring-border" style={{ borderLeft: "3px solid var(--sg-objection)" }}>
            <p className="text-[12.5px] font-bold">{x.o}</p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">{x.r}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PrepareFloat() {
  return (
    <div className="rounded-[18px] bg-[#11211a]/95 p-3.5 text-white shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/15 backdrop-blur-xl">
      <p className="text-[11px] font-bold text-brand-300">Prêt avant l&apos;appel</p>
      <div className="mt-2 flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-full bg-brand-400 text-brand-900">
          <Check className="size-4" />
        </span>
        <p className="text-[13px] leading-snug font-semibold">3 objections préparées pour {STORY.prospect.split(",")[0]}</p>
      </div>
    </div>
  );
}

/* --- Convaincre : onde « À l'écoute » et réplique « À dire » en surimpression ----------- */

function ConvinceView() {
  return (
    <div className="relative h-full min-h-[340px] overflow-hidden rounded-2xl bg-[radial-gradient(70%_70%_at_50%_60%,#1d5a43,#0e2c21_75%)]">
      <span className="absolute top-[58%] left-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand-600 text-[38px] font-semibold text-white">
        C
      </span>
      <span className="absolute bottom-3 left-3.5 text-[12px] font-semibold text-white">Prospect</span>
      <div className="absolute inset-x-3 top-3 flex flex-col items-center gap-2 sm:inset-x-[8%] sm:top-4">
        <PrompterBar />
        <SayCard hint="Creuse avant de répondre" text={<>Qu&apos;est-ce que cet autre devis inclut pour <Mark>le suivi après la mise en ligne</Mark> ?</>} className="w-full" />
      </div>
    </div>
  );
}

function ConvinceFloat() {
  return (
    <div className="flex items-center gap-3 rounded-full bg-[#11211a]/95 py-2 pr-4 pl-2 text-white shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/15 backdrop-blur-xl">
      <span className="relative grid size-9 place-items-center rounded-full bg-brand-500">
        <span aria-hidden="true" className="absolute inset-0 rounded-full shadow-[0_0_30px_6px_rgb(63_197_148/0.6)]" />
        <SoundWave bars={5} className="relative h-3.5 text-white" />
      </span>
      <div>
        <p className="text-[12.5px] font-bold">À l&apos;écoute</p>
        <p className="text-[11.5px] text-white/60">« {STORY.objection} »</p>
      </div>
    </div>
  );
}

/* --- Analyser : onglets Transcription / Suggestions, voix Toi et Prospect --------------- */

function AnalyzeView() {
  const lines = [
    { who: "Toi", t: "Le suivi comprend trois mois de corrections et un point chaque mois." },
    { who: "Prospect", t: STORY.objection },
    { who: "Toi", t: STORY.reply },
    { who: "Prospect", t: "Honnêtement, je ne sais pas. Je vais regarder." },
  ];
  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-[14px] font-bold">Rendez-vous · {STORY.prospect.split(",")[0]}</p>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">Terminé</span>
      </div>
      <div className="mt-3 inline-flex rounded-lg bg-secondary p-1 text-[12px] font-semibold">
        <span className="rounded-md bg-card px-3 py-1 shadow-xs">Transcription (4)</span>
        <span className="px-3 py-1 text-muted-foreground">Suggestions (1)</span>
      </div>
      <ol className="mt-3 grid gap-1 rounded-2xl bg-card p-2.5 ring-1 ring-border">
        {lines.map((l, i) => (
          <li key={i} className="grid grid-cols-[72px_minmax(0,1fr)] gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] leading-relaxed">
            <span className={cn("font-bold", l.who === "Toi" ? "text-brand-700" : "text-foreground")}>{l.who}</span>
            <p>{l.t}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function AnalyzeFloat() {
  return (
    <div className="rounded-2xl bg-card p-3.5 text-foreground shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] ring-1 ring-border" style={{ borderLeft: "3px solid var(--sg-question)" }}>
      <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase" style={{ color: "var(--sg-question)" }}>
        <CircleHelp className="size-3.5" /> Question à poser
      </p>
      <p className="mt-1 text-[13px] font-bold">Creuse avant de répondre</p>
      <p className="mt-1.5 border-l-2 pl-2.5 text-[12px] text-muted-foreground italic">« {STORY.objection} »</p>
    </div>
  );
}

/* --- Progresser : annotation sur la réplique, statut « Bientôt disponible » -------------- */

function GrowView() {
  return (
    <div className="max-w-[560px]">
      <div className="flex items-center gap-2">
        <p className="text-[14px] font-bold">Coaching personnalisé</p>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-bold text-muted-foreground ring-1 ring-border">Bientôt disponible</span>
      </div>
      <ol className="mt-4 grid gap-1 rounded-2xl bg-card p-2.5 ring-1 ring-border">
        <li className="grid grid-cols-[72px_minmax(0,1fr)] gap-2 px-2.5 py-1.5 text-[12.5px] leading-relaxed">
          <span className="font-bold">Prospect</span>
          <p>{STORY.objection}</p>
        </li>
        <li className="grid grid-cols-[72px_minmax(0,1fr)] gap-2 rounded-lg bg-brand-50/70 px-2.5 py-1.5 text-[12.5px] leading-relaxed ring-1 ring-brand-200">
          <span className="font-bold text-brand-700">Toi</span>
          <p>
            <span className="underline decoration-[var(--sg-opportunity)] decoration-wavy underline-offset-4">On peut baisser un peu le prix si besoin.</span>
          </p>
        </li>
      </ol>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {[
          { icon: GraduationCap, t: "Coaching après chaque appel" },
          { icon: MessageSquareQuote, t: "Simulation de rendez-vous" },
          { icon: TrendingUp, t: "Suivi de ta progression" },
        ].map((x) => (
          <div key={x.t} className="flex items-center gap-2 rounded-xl border border-dashed border-input bg-card/70 px-3 py-2.5">
            <x.icon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="text-[12px] font-semibold">{x.t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function GrowFloat() {
  return (
    <div className="rounded-[18px] bg-white p-3.5 text-foreground shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] ring-1 ring-black/5">
      <p className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: "var(--sg-opportunity)" }}>
        <Sparkles className="size-3.5" />
        Annotation
      </p>
      <p className="mt-1 text-[13px] leading-snug font-semibold">Tu as parlé prix avant de savoir ce que contient l&apos;autre devis. Pose d&apos;abord une question.</p>
    </div>
  );
}
