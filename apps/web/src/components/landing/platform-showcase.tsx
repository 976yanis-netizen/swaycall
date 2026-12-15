"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronLeft, Lock, Mic, MonitorSpeaker, Pause, Play, RotateCw, Sparkles, Square, LifeBuoy, Info } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import {
  AccueilIcon,
  AideIcon,
  AppelsIcon,
  CoachingIcon,
  ConnaissancesIcon,
  CopiloteIcon,
  DocumentIcon,
  ExtensionIcon,
  NotificationsIcon,
  OffresIcon,
  ParametresIcon,
  PerformancesIcon,
  type IconComponent,
} from "@/components/brand/app-icons";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "./use-reduced-motion";
import { DEMO_CALL, PrompterBar, SuggestionCard, WebcamScene } from "./call-scene";

/*
 * « La plateforme » : sélecteur App web / Extension au-dessus d'un grand cadre gris clair.
 * Le contour de la pilule active se trace en ~7 s ; à la fin, l'autre aperçu s'affiche et le tracé repart.
 * Cycle suspendu : pause demandée, section hors écran, onglet du navigateur masqué, navigation clavier
 * dans le sélecteur. Mouvement réduit : pas de rotation, changements manuels immédiats.
 */

const DURATION_MS = 7000;
const TABS = [
  { key: "web", label: "App web" },
  { key: "extension", label: "Extension" },
] as const;

/** Périmètre d'une pilule (rectangle à bords entièrement arrondis), pour le tracé du contour. */
function pillPerimeter(w: number, h: number) {
  const r = h / 2;
  return 2 * (w - 2 * r) + 2 * Math.PI * r;
}

export function PlatformShowcase() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [keyboardInside, setKeyboardInside] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const stroke = useRef<SVGRectElement>(null);
  const elapsed = useRef(0);

  const running = !reduced && !userPaused && onScreen && pageVisible && !keyboardInside;
  const perimeter = pillPerimeter(size.w, size.h);

  const draw = useCallback(
    (progress: number) => {
      if (stroke.current) stroke.current.style.strokeDashoffset = String(perimeter * (1 - progress));
    },
    [perimeter],
  );

  // Taille de la pilule active (le contour suit sa forme exacte).
  useLayoutEffect(() => {
    const el = tabs.current[active];
    if (!el) return;
    const measure = () => setSize({ w: el.offsetWidth, h: el.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [active]);

  // Visible à l'écran ?
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Onglet du navigateur masqué ?
  useEffect(() => {
    const onChange = () => setPageVisible(!document.hidden);
    onChange();
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  // Boucle du tracé. Le temps écoulé est conservé pendant une pause, remis à zéro à chaque changement.
  useEffect(() => {
    draw(reduced ? 1 : elapsed.current / DURATION_MS);
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - last;
      last = now;
      const progress = Math.min(1, elapsed.current / DURATION_MS);
      draw(progress);
      if (progress >= 1) {
        elapsed.current = 0;
        setActive((i) => (i + 1) % TABS.length);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, active, reduced, draw]);

  const select = (i: number) => {
    elapsed.current = 0;
    draw(reduced ? 1 : 0);
    setActive(i);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : (active + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    select(next);
    tabs.current[next]?.focus();
  };

  return (
    <div ref={root}>
      <div className="flex items-center gap-2 px-3 sm:px-0">
        <div
          role="tablist"
          aria-label="Aperçus de la plateforme"
          onKeyDown={onKey}
          onFocus={(e) => {
            if (e.target.matches(":focus-visible")) setKeyboardInside(true);
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setKeyboardInside(false);
          }}
          className="inline-flex items-center gap-1 rounded-full bg-secondary p-1 ring-1 ring-border"
        >
          {TABS.map((t, i) => {
            const on = i === active;
            return (
              <button
                key={t.key}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`plateforme-${t.key}`}
                aria-selected={on}
                aria-controls="plateforme-apercu"
                tabIndex={on ? 0 : -1}
                onClick={() => select(i)}
                className={cn(
                  "relative h-9 rounded-full px-4 text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 sm:px-5",
                  on ? "bg-card text-foreground shadow-[0_1px_2px_rgb(13_20_17/0.08)] ring-1 ring-border" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
                {/* Contour qui se trace autour de la pilule active : il donne le rythme de la bascule */}
                {on && size.w > 0 && (
                  <svg aria-hidden="true" className="pointer-events-none absolute -inset-px overflow-visible" width={size.w + 2} height={size.h + 2}>
                    <rect
                      ref={stroke}
                      x={1}
                      y={1}
                      width={size.w}
                      height={size.h}
                      rx={size.h / 2}
                      fill="none"
                      stroke="var(--color-brand-600)"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeDasharray={perimeter}
                      // Valeur de départ ; la boucle d'animation pilote ensuite le tracé.
                      strokeDashoffset={reduced ? 0 : perimeter}
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
        {!reduced && (
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-pressed={userPaused}
            aria-label={userPaused ? "Reprendre la rotation des aperçus" : "Mettre en pause la rotation des aperçus"}
            title={userPaused ? "Reprendre" : "Mettre en pause"}
            className="grid size-9 place-items-center rounded-full text-muted-foreground ring-1 ring-border transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            {userPaused ? <Play className="size-3.5 fill-current" /> : <Pause className="size-3.5" />}
          </button>
        )}
      </div>

      {/* Grand cadre gris clair, hauteur stable : seul l'aperçu change */}
      <div
        id="plateforme-apercu"
        role="tabpanel"
        aria-labelledby={`plateforme-${TABS[active].key}`}
        className="relative mt-5 h-[560px] overflow-hidden rounded-[28px] bg-[#f2f3f1] ring-1 ring-border sm:mt-6 sm:h-[560px] sm:rounded-[32px] lg:h-[600px]"
      >
        <div className="absolute inset-x-3 top-3 bottom-3 sm:inset-x-[5%] sm:top-8 sm:bottom-8 lg:inset-x-[7%]">
          <div key={TABS[active].key} className="sc-fade-up h-full overflow-hidden rounded-[20px] bg-[#0a0a0a] p-1.5 shadow-[0_40px_80px_-40px_rgb(13_20_17/0.55)]">
            {active === 0 ? <AppWebPreview /> : <ExtensionPreview />}
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[12px] text-muted-foreground">Aperçus illustratifs, chiffres et noms de démonstration</p>
    </div>
  );
}

/* --- App web : le tableau de bord, barre latérale sombre ------------------------------ */

const NAV_GROUPS: { label: string; items: { label: string; icon: IconComponent; on?: boolean }[] }[] = [
  {
    label: "Espace de travail",
    items: [
      { label: "Accueil", icon: AccueilIcon, on: true },
      { label: "Mes appels", icon: AppelsIcon },
      { label: "Préparation d'appel", icon: DocumentIcon },
      { label: "Mon copilote", icon: CopiloteIcon },
      { label: "Mes offres", icon: OffresIcon },
      { label: "Base de connaissances", icon: ConnaissancesIcon },
    ],
  },
  {
    label: "Progression commerciale",
    items: [
      { label: "Performances", icon: PerformancesIcon },
      { label: "Coaching", icon: CoachingIcon },
    ],
  },
];

const KPIS = [
  { k: "CA signé", v: "6 300 €" },
  { k: "Contrats signés", v: "2" },
  { k: "Taux de closing", v: "40 %" },
  { k: "Rendez-vous", v: "5" },
];

function AppWebPreview() {
  return (
    <div role="img" aria-label="Aperçu du tableau de bord SwayCall, avec des chiffres de démonstration" className="flex h-full gap-1.5 text-sidebar-foreground">
      <aside className="hidden w-[196px] shrink-0 flex-col px-2 py-2.5 md:flex">
        <div className="flex items-center gap-2 px-2">
          <LogoMark className="size-4 text-white" />
          <span className="text-[13px] font-extrabold tracking-[-0.02em] text-white">SwayCall</span>
          <span className="ml-auto rounded-md bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-white/70">BÊTA</span>
        </div>
        <span className="mt-3 flex items-center gap-2 rounded-lg bg-white/[0.06] px-2 py-1.5 text-[11.5px] ring-1 ring-white/10">
          <span className="size-3 rounded-full bg-[radial-gradient(circle_at_35%_30%,#bdf5e2,#3fc594_55%,#0e6b4b)]" />
          Assistant
        </span>
        {NAV_GROUPS.map((g) => (
          <div key={g.label} className="mt-3">
            <p className="px-2 text-[10px] font-semibold text-sidebar-muted">{g.label}</p>
            <ul className="mt-1 grid gap-0.5">
              {g.items.map((it) => (
                <li key={it.label} className={cn("flex items-center gap-2 rounded-lg px-2 py-[5px] text-[11.5px]", it.on ? "bg-sidebar-accent text-white" : "text-sidebar-foreground/80")}>
                  <it.icon className="size-3.5" />
                  {it.label}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <ul className="mt-auto grid gap-0.5 text-[11.5px] text-sidebar-foreground/80">
          {[
            { label: "Extension Chrome", icon: ExtensionIcon },
            { label: "Notifications", icon: NotificationsIcon },
            { label: "Aide et feedback", icon: AideIcon },
            { label: "Paramètres", icon: ParametresIcon },
          ].map((it) => (
            <li key={it.label} className="flex items-center gap-2 px-2 py-[5px]">
              <it.icon className="size-3.5" />
              {it.label}
            </li>
          ))}
          <li className="mt-1.5 flex items-center gap-2 border-t border-sidebar-border px-2 pt-2.5">
            <span className="grid size-6 place-items-center rounded-full bg-brand-700 text-[10.5px] font-bold text-white">L</span>
            <span className="text-white">Léa</span>
          </li>
        </ul>
      </aside>

      <div className="min-w-0 flex-1 overflow-hidden rounded-[14px] bg-background p-3 text-foreground sm:p-5">
        {/* Bandeau des performances, en quatre colonnes */}
        <div className="rounded-xl bg-card p-3 ring-1 ring-border sm:p-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold">
              30 derniers jours <ChevronDown className="size-3" />
            </span>
            <span className="hidden items-center gap-1 text-muted-foreground sm:inline-flex">
              Voir les performances <ArrowRight className="size-3" />
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            {KPIS.map((k) => (
              <div key={k.k} className="border-l border-border pl-3 first:border-l-0 first:pl-0 sm:[&:nth-child(3)]:border-l sm:[&:nth-child(3)]:pl-3 [&:nth-child(3)]:border-l-0 [&:nth-child(3)]:pl-0">
                <dt className="text-[10.5px] font-semibold text-muted-foreground">{k.k}</dt>
                <dd className="mt-0.5 text-[18px] font-extrabold tracking-[-0.02em] tabular-nums sm:text-[20px]">{k.v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2.5 text-[10px] text-muted-foreground">Chiffres de démonstration</p>
        </div>

        <div className="mt-4 flex flex-col items-center text-center sm:mt-6">
          <LogoMark className="size-5" />
          <p className="mt-2 text-[18px] font-extrabold tracking-[-0.03em] sm:text-[22px]">Bon retour, Léa.</p>
          <p className="mt-1 max-w-[340px] text-[11.5px] text-muted-foreground">
            Ton prochain rendez-vous est prêt : {DEMO_CALL.prospect}, {DEMO_CALL.company}.
          </p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-brand-900 px-3 py-1.5 text-[11.5px] font-semibold text-white">
            Ouvrir la préparation <ArrowRight className="size-3" />
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:mt-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="grid gap-3">
            <div className="rounded-xl bg-card p-3 ring-1 ring-border">
              <p className="text-[12px] font-bold">Préparations d&apos;appel</p>
              <ul className="mt-2 grid gap-1.5">
                {[
                  { t: `${DEMO_CALL.prospect} · ${DEMO_CALL.company}`, s: `Découverte · ${DEMO_CALL.offer}` },
                  { t: "Hugo Bernard · Maison Créative", s: "Closing · Identité visuelle" },
                ].map((p) => (
                  <li key={p.t} className="flex items-center gap-2.5 rounded-lg bg-background px-2.5 py-2 ring-1 ring-border">
                    <DocumentIcon className="size-3.5 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-semibold">{p.t}</p>
                      <p className="truncate text-[10.5px] text-muted-foreground">{p.s}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="hidden rounded-xl bg-card p-3 ring-1 ring-border sm:block">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-bold">Derniers rendez-vous</p>
                <span className="text-[10.5px] text-muted-foreground">Tous les appels</span>
              </div>
              <ul className="mt-2 grid gap-1.5">
                {[
                  { t: "Studio Rivage", s: "Refonte e-commerce · 34 min", st: "Terminé" },
                  { t: "Maison Créative", s: "Identité visuelle · 41 min", st: "Terminé" },
                ].map((c) => (
                  <li key={c.t} className="flex items-center gap-2.5 px-1 py-1">
                    <AppelsIcon className="size-3.5 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-semibold">{c.t}</p>
                      <p className="truncate text-[10.5px] text-muted-foreground">{c.s}</p>
                    </div>
                    <span className="text-[10.5px] font-semibold text-brand-700">{c.st}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="hidden self-start rounded-xl bg-card p-3 ring-1 ring-border lg:block">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-bold">Configurer mon copilote</p>
              <span className="text-[10.5px] text-muted-foreground">Masquer</span>
            </div>
            <p className="mt-1 text-[10.5px] text-muted-foreground">5 étapes sur 7</p>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-secondary">
              <span className="block h-full w-[71%] rounded-full bg-brand-600" />
            </span>
            <p className="mt-3 flex items-center gap-2 text-[11px] font-semibold">
              <span className="size-3 rounded-full ring-1 ring-input" />
              Ajoute tes documents de référence
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* --- Extension : la visio à gauche, le panneau SwayCall à droite ----------------------- */

const TRANSCRIPT = [
  { who: "Prospect", text: "Votre proposition m'intéresse, mais j'ai reçu un devis moins cher." },
  { who: "Toi", text: "Je comprends. Qu'est-ce que cet autre devis inclut pour le suivi après la mise en ligne ?" },
  { who: "Prospect", text: "Je ne sais pas trop, je crois qu'il n'y a rien après la livraison." },
];

function ExtensionPreview() {
  return (
    <div
      role="img"
      aria-label="Aperçu de l'extension SwayCall dans une visio : prompteur au-dessus de l'appel et panneau avec les onglets Suggestions et Transcription"
      className="flex h-full flex-col overflow-hidden rounded-[14px] bg-[#f1f4f2]"
    >
      {/* Barre du navigateur, épurée */}
      <div className="flex shrink-0 items-center gap-3 border-b border-black/[0.06] px-3 py-2">
        <span className="hidden gap-1.5 sm:flex" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="hidden items-center gap-2.5 text-black/40 sm:flex" aria-hidden="true">
          <ChevronLeft className="size-3.5" />
          <RotateCw className="size-3" />
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11.5px] text-black/50 ring-1 ring-black/[0.06]">
          <Lock className="size-3 shrink-0" />
          <span className="truncate">Rendez-vous découverte · {DEMO_CALL.company}</span>
        </span>
        <span className="hidden rounded-md bg-brand-50 p-1 ring-1 ring-brand-100 sm:block">
          <LogoMark className="size-3.5" />
        </span>
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1.5fr)_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_272px] md:grid-rows-1 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Réunion */}
        <div className="flex min-h-0 flex-col bg-[#121714] p-2 sm:p-2.5">
          <div className="hidden items-center gap-2 px-1 pb-2 text-[12px] font-semibold text-white/80 sm:flex">
            Rendez-vous découverte
            <Info className="size-3.5 text-white/45" />
          </div>
          <WebcamScene className="min-h-0 flex-1 rounded-[12px]" portraitClassName="top-[34%] sm:top-[38%]">
            <div className="absolute inset-x-2 top-2.5 flex flex-col items-center gap-2 sm:inset-x-[7%] sm:top-3">
              <PrompterBar />
              <SuggestionCard className="max-w-[520px]" />
            </div>
          </WebcamScene>
        </div>

        {/* Panneau latéral SwayCall */}
        <aside className="flex min-h-0 flex-col border-t border-black/[0.06] bg-white text-[#1c2420] md:border-t-0 md:border-l">
          <div className="hidden items-center gap-2 border-b border-black/[0.06] px-3.5 py-2.5 md:flex">
            <LogoMark className="size-4" />
            <span className="text-[14px] font-extrabold tracking-[-0.02em]">SwayCall</span>
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#fff6e5] px-2 py-0.5 text-[11px] font-bold text-[#9a5b00]">
              <span className="size-1.5 rounded-full bg-current" />
              Démo
            </span>
          </div>
          <div className="hidden flex-wrap gap-1.5 px-3.5 pt-2.5 md:flex">
            {[
              { label: "Micro", icon: Mic },
              { label: "Onglet", icon: MonitorSpeaker },
            ].map(({ label, icon: Icon }) => (
              <span key={label} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 ring-1 ring-brand-100">
                <Icon className="size-3" />
                {label}
              </span>
            ))}
          </div>
          <p className="hidden items-center gap-1.5 px-3.5 pt-2 text-[11.5px] text-black/50 md:flex">
            <Sparkles className="size-3.5 text-brand-600" />
            Copilote de closing
          </p>

          {/* Onglets du panneau : l'élément à faire ressortir */}
          <div className="mx-3 mt-2.5 grid grid-cols-2 gap-1 rounded-full bg-[#eef3f0] p-1 text-[12px] font-semibold ring-2 ring-brand-300/70 md:mx-3.5">
            <span className="rounded-full py-1.5 text-center text-black/55">Suggestions (2)</span>
            <span className="rounded-full bg-white py-1.5 text-center shadow-sm">Transcription</span>
          </div>

          <div className="relative min-h-0 flex-1 overflow-hidden px-3 pt-2.5 pb-2 md:px-3.5">
            <div className="flex flex-col gap-2">
              {TRANSCRIPT.map((s, i) => (
                <div
                  key={i}
                  className={cn(
                    "rounded-2xl px-3 py-2 text-[11.5px] leading-relaxed",
                    s.who === "Toi" ? "ml-5 bg-brand-50/70" : "mr-5 bg-white shadow-[0_4px_16px_-6px_rgb(0_0_0/0.15)] ring-1 ring-black/[0.05]",
                    i === 0 && "hidden md:block",
                  )}
                >
                  <p className="text-[10.5px] font-bold text-black/45">{s.who}</p>
                  <p className="mt-0.5 text-black/80">{s.text}</p>
                </div>
              ))}
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white" />
          </div>

          <div className="hidden items-center gap-1.5 border-t border-black/[0.06] px-3.5 py-2.5 text-[11.5px] font-semibold md:flex">
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 ring-1 ring-black/10">
              <Pause className="size-3" /> Pause
            </span>
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 ring-1 ring-black/10">
              <LifeBuoy className="size-3" /> Aide
            </span>
            <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#c42b3f] px-2.5 py-1.5 text-white">
              <Square className="size-2.5 fill-current" /> Terminer
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
