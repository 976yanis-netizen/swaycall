"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  BarChart3,
  Briefcase,
  CalendarCheck,
  GraduationCap,
  LifeBuoy,
  MessageSquareQuote,
  Pin,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  UserRoundCheck,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/*
 * Onglets minutés au-dessus d'une fenêtre produit, posée sur un paysage (dans l'esprit du bloc
 * « Features 18 » de React Bits Pro, réécrit ici : la licence Pro n'est pas installée dans le projet).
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

  return (
    <div
      className="relative overflow-hidden rounded-[28px] sm:rounded-[36px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Landscape />

      <div className="relative px-4 pt-8 pb-6 sm:px-10 sm:pt-12 sm:pb-10">
        {/* Onglets */}
        <div role="tablist" aria-label="Les piliers de SwayCall" className="mx-auto grid max-w-[860px] grid-cols-2 gap-2 sm:grid-cols-4">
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
                onClick={() => select(i)}
                className={cn(
                  "group relative overflow-hidden rounded-2xl px-4 pt-3 pb-4 text-left backdrop-blur-md transition-colors",
                  on ? "bg-white/90 text-brand-900 shadow-[0_12px_30px_-12px_rgb(0_0_0/0.45)]" : "bg-black/20 text-white/85 hover:bg-black/30",
                )}
              >
                <span className={cn("text-[11px] font-bold tabular-nums", on ? "text-brand-600" : "text-white/55")}>0{i + 1}</span>
                <span className="mt-0.5 block text-[15px] font-extrabold tracking-[-0.02em]">{p.label}</span>
                <span className={cn("absolute inset-x-4 bottom-2 h-[3px] overflow-hidden rounded-full", on ? "bg-brand-100" : "bg-white/15")}>
                  <span
                    className="block h-full rounded-full bg-brand-500"
                    style={{ width: on ? `${auto ? progress * 100 : 100}%` : "0%" }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        {/* Texte du pilier */}
        <div key={pillar.key} className="sc-fade-up mx-auto mt-8 max-w-[640px] text-center text-white">
          {pillar.status && (
            <span className="mb-3 inline-block rounded-full bg-black/25 px-3 py-1 text-[11.5px] font-bold text-white/85 ring-1 ring-white/20 backdrop-blur">
              {pillar.status}
            </span>
          )}
          <h3 className="text-[24px] leading-[1.12] font-extrabold tracking-[-0.035em] text-balance [text-shadow:0_2px_24px_rgb(0_0_0/0.25)] sm:text-[32px]">
            {pillar.title}
          </h3>
          <p className="mt-3 text-[15px] leading-relaxed text-balance text-white/80">{pillar.text}</p>
        </div>

        {/* Fenêtre produit */}
        <div id="pilier-panneau" role="tabpanel" aria-labelledby={`pilier-${pillar.key}`} className="mx-auto mt-8 max-w-[980px]">
          <ProductWindow active={pillar.key} />
        </div>
        <p className="mt-4 text-center text-[11.5px] text-white/60">Aperçu illustratif, données d&apos;exemple</p>
      </div>
    </div>
  );
}

/** Paysage de collines vertes en SVG, avec grain : sert de « photo » de fond. */
function Landscape() {
  return (
    <svg aria-hidden="true" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1600 1000">
      <defs>
        <linearGradient id="ls-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--brand-900)" }} />
          <stop offset="0.45" style={{ stopColor: "var(--brand-700)" }} />
          <stop offset="0.75" style={{ stopColor: "var(--brand-400)" }} />
          <stop offset="1" style={{ stopColor: "var(--brand-200)" }} />
        </linearGradient>
        <radialGradient id="ls-sun" cx="0.5" cy="0.62" r="0.45">
          <stop offset="0" style={{ stopColor: "var(--brand-100)" }} stopOpacity="0.9" />
          <stop offset="0.4" style={{ stopColor: "var(--accent-cyan)" }} stopOpacity="0.35" />
          <stop offset="1" style={{ stopColor: "var(--accent-cyan)" }} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ls-h1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--brand-500)" }} />
          <stop offset="1" style={{ stopColor: "var(--brand-800)" }} />
        </linearGradient>
        <linearGradient id="ls-h2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--brand-600)" }} />
          <stop offset="1" style={{ stopColor: "var(--brand-900)" }} />
        </linearGradient>
        <linearGradient id="ls-h3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--brand-800)" }} />
          <stop offset="1" stopColor="#06140f" />
        </linearGradient>
        <filter id="ls-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="table" tableValues="0 0.08" />
          </feComponentTransfer>
        </filter>
      </defs>
      <rect width="1600" height="1000" fill="url(#ls-sky)" />
      <rect width="1600" height="1000" fill="url(#ls-sun)" />
      <path d="M0 640 C 220 560 380 600 560 570 C 760 535 900 600 1080 560 C 1260 520 1420 580 1600 545 L1600 1000 L0 1000Z" fill="url(#ls-h1)" opacity="0.85" />
      <path d="M0 720 C 180 660 360 700 540 680 C 760 655 880 730 1100 700 C 1300 672 1460 710 1600 690 L1600 1000 L0 1000Z" fill="url(#ls-h2)" opacity="0.92" />
      <path d="M0 820 C 260 770 420 820 660 800 C 900 780 1060 840 1300 810 C 1440 792 1530 805 1600 800 L1600 1000 L0 1000Z" fill="url(#ls-h3)" />
      <rect width="1600" height="1000" filter="url(#ls-grain)" />
    </svg>
  );
}

/** Fenêtre de l'espace SwayCall : cadre noir, barre latérale, panneau clair (comme l'application). */
function ProductWindow({ active }: { active: PillarKey }) {
  const nav = [
    { key: "prepare", icon: CalendarCheck },
    { key: "convince", icon: MessageSquareQuote },
    { key: "analyze", icon: BarChart3 },
    { key: "grow", icon: GraduationCap },
  ] as const;
  return (
    <div className="overflow-hidden rounded-[22px] bg-sidebar p-1.5 shadow-[0_40px_80px_-24px_rgb(0_0_0/0.65)] ring-1 ring-white/10">
      <div className="flex gap-1.5">
        <div className="hidden w-14 shrink-0 flex-col items-center gap-2 py-3 sm:flex">
          <LogoMark className="mb-2 size-6 text-white" />
          {nav.map((n) => (
            <span
              key={n.key}
              className={cn(
                "grid size-9 place-items-center rounded-xl transition-colors",
                n.key === active ? "bg-sidebar-accent text-white" : "text-sidebar-muted",
              )}
            >
              <n.icon className="size-4" />
            </span>
          ))}
        </div>
        <div className="min-h-[340px] flex-1 overflow-hidden rounded-[16px] bg-background p-4 sm:min-h-[380px] sm:p-6">
          <div key={active} className="sc-fade-up h-full">
            {active === "prepare" && <PrepareView />}
            {active === "convince" && <ConvinceView />}
            {active === "analyze" && <AnalyzeView />}
            {active === "grow" && <GrowView />}
          </div>
        </div>
      </div>
    </div>
  );
}

function PrepareView() {
  return (
    <div className="grid gap-4 md:grid-cols-[1.1fr_1fr]">
      <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-900 text-white">
            <CalendarCheck className="size-4" />
          </span>
          <p className="text-[13.5px] font-bold">Rendez-vous de closing</p>
          <span className="ml-auto rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 ring-1 ring-brand-100">Prête</span>
        </div>
        <dl className="mt-4 flex flex-col gap-2">
          {[
            { icon: UserRoundCheck, k: "Prospect", v: "Lucas, fondateur d'une marque e-commerce" },
            { icon: Target, k: "Objectif", v: "Signer l'accompagnement aujourd'hui" },
            { icon: Briefcase, k: "Offre", v: "Refonte du site + acquisition, 3 mois" },
          ].map((r) => (
            <div key={r.k} className="flex items-start gap-2.5 rounded-xl bg-background px-3 py-2.5 ring-1 ring-border">
              <r.icon className="mt-0.5 size-3.5 shrink-0 text-brand-600" />
              <div>
                <dt className="text-[11px] font-semibold text-muted-foreground">{r.k}</dt>
                <dd className="text-[12.5px] font-semibold">{r.v}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
      <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
        <p className="text-[13.5px] font-bold">Objections préparées</p>
        <ul className="mt-3 flex flex-col gap-2">
          {[
            { o: "« C'est trop cher. »", r: "Ramène au coût d'un mois sans ventes." },
            { o: "« Je dois en parler à mon associé. »", r: "Propose un appel à trois cette semaine." },
            { o: "« On verra en janvier. »", r: "Montre ce que coûte l'attente." },
          ].map((x) => (
            <li key={x.o} className="rounded-xl bg-background px-3 py-2.5 ring-1 ring-border">
              <p className="text-[12.5px] font-bold" style={{ color: "var(--sg-objection)" }}>
                {x.o}
              </p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">{x.r}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ConvinceView() {
  return (
    <div className="relative grid h-full min-h-[300px] place-items-center overflow-hidden rounded-2xl bg-[linear-gradient(160deg,#1d2a25,#0e1512)] p-4">
      <span className="grid size-20 place-items-center rounded-full bg-white/[0.07] text-white/45 ring-1 ring-white/10">
        <UserRound className="size-8" />
      </span>
      <span className="absolute bottom-3 left-3 rounded-md bg-black/40 px-2 py-0.5 text-[11px] font-medium text-white/80">Prospect</span>

      <div className="absolute inset-x-3 top-3 sm:inset-x-[10%] sm:top-4">
        <div className="mx-auto flex w-fit items-center gap-1.5 rounded-full bg-card px-2 py-1 shadow-lg ring-1 ring-border">
          <LogoMark className="size-3.5" />
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-bold text-brand-700">
            <span className="size-1.5 animate-pulse rounded-full bg-brand-500" />
            À l&apos;écoute
          </span>
          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold text-brand-700 ring-1 ring-brand-200">
            <LifeBuoy className="size-3" />
            Aide
          </span>
        </div>
        <div className="mt-2 rounded-2xl bg-card p-4 shadow-[0_20px_40px_rgb(0_0_0/0.35)] ring-1 ring-border">
          <div className="flex items-center gap-1.5 text-[11.5px]">
            <span className="size-1.5 rounded-full" style={{ background: "var(--sg-question)" }} />
            <span className="font-bold" style={{ color: "var(--sg-question)" }}>
              À dire
            </span>
            <span className="text-muted-foreground">· Identifie ce qui manque</span>
            <Pin className="ml-auto size-3.5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-[16px] leading-snug font-bold tracking-[-0.015em] sm:text-[19px]">
            <span className="text-brand-500">« </span>Qu&apos;est-ce qui te manquerait aujourd&apos;hui pour{" "}
            <span className="rounded bg-brand-100 px-1">décider sereinement</span> ?<span className="text-brand-500"> »</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function AnalyzeView() {
  return (
    <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
      <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
        <div className="flex items-center justify-between">
          <p className="text-[13.5px] font-bold">Closing · Lucas</p>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">Terminé</span>
        </div>
        <ul className="mt-3 flex flex-col gap-2.5">
          {[
            { who: "Prospect", t: "Le format me plaît, mais c'est un vrai budget pour nous." },
            { who: "Toi", t: "Qu'est-ce qui te manquerait pour décider sereinement ?" },
            { who: "Prospect", t: "Savoir en combien de temps on voit les premiers résultats." },
          ].map((l, i) => (
            <li key={i} className={cn("flex flex-col gap-0.5", l.who === "Toi" && "items-end")}>
              <span className="text-[10.5px] font-bold text-muted-foreground">{l.who}</span>
              <span
                className={cn(
                  "max-w-[90%] rounded-xl px-3 py-1.5 text-[12px] leading-snug",
                  l.who === "Toi" ? "bg-brand-900 text-white" : "bg-background ring-1 ring-border",
                )}
              >
                {l.t}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-3">
        <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
          <p className="text-[12px] font-semibold text-muted-foreground">Suggestions reçues</p>
          <div className="mt-2 flex flex-col gap-1.5">
            {[
              { c: "var(--sg-objection)", l: "Objection détectée", n: 2 },
              { c: "var(--sg-question)", l: "Question à poser", n: 3 },
              { c: "var(--sg-buying-signal)", l: "Signal d'achat", n: 1 },
            ].map((s) => (
              <div key={s.l} className="flex items-center gap-2 text-[12.5px]">
                <span className="size-2 rounded-full" style={{ background: s.c }} />
                <span className="font-medium">{s.l}</span>
                <span className="ml-auto font-bold tabular-nums">{s.n}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-dashed border-input bg-card/60 p-4">
          <p className="inline-flex items-center gap-1.5 text-[12px] font-bold text-muted-foreground">
            <TrendingUp className="size-3.5" />
            Analyse de performance
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">Bientôt disponible</p>
        </div>
      </div>
    </div>
  );
}

function GrowView() {
  return (
    <div className="grid h-full gap-4 md:grid-cols-2">
      <div className="rounded-2xl border border-dashed border-brand-200 bg-card p-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 ring-1 ring-brand-100">
          <Sparkles className="size-3" />
          Coaching personnalisé
        </span>
        <p className="mt-4 text-[15px] leading-snug font-bold tracking-[-0.01em]">
          « Tu réponds au prix avant d&apos;avoir creusé l&apos;objection. Pose d&apos;abord une question. »
        </p>
        <p className="mt-3 text-[12px] text-muted-foreground">Exemple de conseil tiré d&apos;un appel</p>
      </div>
      <div className="flex flex-col gap-3">
        {[
          { icon: GraduationCap, t: "Coaching après chaque appel" },
          { icon: MessageSquareQuote, t: "Simulation de rendez-vous" },
          { icon: TrendingUp, t: "Suivi de ta progression" },
        ].map((x) => (
          <div key={x.t} className="flex items-center gap-3 rounded-2xl border border-dashed border-input bg-card/70 px-4 py-3.5">
            <x.icon className="size-4 text-muted-foreground" />
            <span className="text-[13px] font-semibold">{x.t}</span>
            <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-[10.5px] font-bold text-muted-foreground">Bientôt</span>
          </div>
        ))}
      </div>
    </div>
  );
}
