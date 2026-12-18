"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, CalendarDays, Check, ChevronLeft, Clock3, Ellipsis, Lock, Pause, Play, RotateCw } from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/logo";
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
import { PORTRAITS } from "./scene-bits";
import { Key, PrompterBar, SuggestionCard, WebcamScene } from "./call-scene";
import type { T } from "./i18n";
import { useT } from "./locale-context";

/*
 * « La plateforme » : sélecteur App web / Extension au-dessus d'un grand cadre gris clair.
 * Le contour de la pilule active se trace en ~7 s ; à la fin, l'autre aperçu s'affiche et le tracé repart.
 * Cycle suspendu : pause demandée, section hors écran, onglet du navigateur masqué, navigation clavier
 * dans le sélecteur. Mouvement réduit : pas de rotation, changements manuels immédiats.
 */

const DURATION_MS = 7000;
const TABS = [
  { key: "web", fr: "App web", en: "Web app" },
  { key: "extension", fr: "Extension", en: "Extension" },
] as const;

/** Périmètre d'une pilule (rectangle à bords entièrement arrondis), pour le tracé du contour. */
function pillPerimeter(w: number, h: number) {
  const r = h / 2;
  return 2 * (w - 2 * r) + 2 * Math.PI * r;
}

export function PlatformShowcase({ initial = 0 }: { initial?: number }) {
  const t = useT();
  const reduced = useReducedMotion();
  const [active, setActive] = useState(initial);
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
      <div className="flex items-center gap-3">
        <div
          role="tablist"
          aria-label={t("Aperçus de la plateforme", "Platform previews")}
          onKeyDown={onKey}
          onFocus={(e) => {
            if (e.target.matches(":focus-visible")) setKeyboardInside(true);
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setKeyboardInside(false);
          }}
          className="inline-flex items-center gap-1 rounded-full bg-secondary p-1 ring-1 ring-border"
        >
          {TABS.map((tab, i) => {
            const on = i === active;
            return (
              <button
                key={tab.key}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`plateforme-${tab.key}`}
                aria-selected={on}
                aria-controls="plateforme-apercu"
                tabIndex={on ? 0 : -1}
                onClick={() => select(i)}
                className={cn(
                  "relative h-11 rounded-full px-3 text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 sm:px-5",
                  on ? "bg-card text-foreground shadow-[0_1px_2px_rgb(13_20_17/0.08)] ring-1 ring-border" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(tab.fr, tab.en)}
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
            aria-label={
              userPaused ? t("Reprendre la rotation des aperçus", "Resume preview rotation") : t("Mettre en pause la rotation des aperçus", "Pause preview rotation")
            }
            title={userPaused ? t("Reprendre", "Resume") : t("Mettre en pause", "Pause")}
            className="grid size-11 place-items-center rounded-full text-muted-foreground ring-1 ring-border transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            {userPaused ? <Play className="size-3.5 fill-current" /> : <Pause className="size-3.5" />}
          </button>
        )}
      </div>

      {/* La plus grande des deux vues fixe la hauteur, y compris au changement de langue. */}
      <div
        id="plateforme-apercu"
        role="tabpanel"
        aria-labelledby={"plateforme-" + TABS[active].key}
        className="@container mt-6 grid overflow-hidden rounded-[var(--mk-radius)] bg-[linear-gradient(130deg,#dcebe6,#f3f5ef_55%,#e0e9e9)] ring-1 ring-black/[0.05] ring-inset"
      >
        <div className="grid p-2.5 @sm:p-6 @3xl:p-8 @5xl:px-12 @5xl:py-10">
          {TABS.map((tab, i) => (
            <div key={tab.key} inert={i !== active} className={cn(
              "col-start-1 row-start-1 grid min-w-0 overflow-hidden rounded-[var(--mk-card)] bg-sidebar p-1 shadow-[0_3px_8px_#142b2121,0_28px_56px_-28px_#142b2166] @sm:rounded-[20px] @sm:p-1.5",
              i === active ? "sc-fade-up" : "invisible"
            )}>
              {tab.key === "web" ? <AppWebPreview /> : <ExtensionPreview />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* --- App web : le tableau de bord, barre latérale sombre ------------------------------ */

const navGroups = (t: T): { label: string; items: { label: string; icon: IconComponent; on?: boolean }[] }[] => [
  {
    label: t("Espace de travail", "Workspace"),
    items: [
      { label: t("Accueil", "Home"), icon: AccueilIcon, on: true },
      { label: t("Mes appels", "My calls"), icon: AppelsIcon },
      { label: t("Préparation d'appel", "Call preparation"), icon: DocumentIcon },
      { label: t("Mon copilote", "My copilot"), icon: CopiloteIcon },
      { label: t("Mes offres", "My offers"), icon: OffresIcon },
      { label: t("Base de connaissances", "Knowledge base"), icon: ConnaissancesIcon },
    ],
  },
  {
    label: t("Progression commerciale", "Sales progress"),
    items: [
      { label: "Performances", icon: PerformancesIcon },
      { label: "Coaching", icon: CoachingIcon },
    ],
  },
];

function AppWebPreview() {
  const t = useT();
  const recent = [
    { initials: "HB", name: "Hugo Bernard", company: "Studio Silex", time: "34 min", status:t("Contrat signé","Signed"), color:"bg-[#e6f0ea] text-[#24573f]" },
    { initials: "CM", name: "Clara Martin", company: "Atelier Nord", time: "41 min", status:t("Relance prévue","Follow-up"), color:"bg-[#f3eee4] text-[#63543a]" },
  ];
  return (
    <div role="img" aria-label={t("Aperçu du tableau de bord de Léa, son prochain rendez-vous, ses derniers appels et ses résultats", "Preview of Léa's next meeting, recent calls and results")} className="flex min-w-0 gap-1.5 text-sidebar-foreground">
      <aside className="hidden w-[54px] shrink-0 flex-col gap-5 py-3 @2xl:flex @4xl:w-[214px] @4xl:px-2">
        <div className="flex items-center justify-center gap-2 px-2 @4xl:justify-start">
          <Logo onDark className="hidden h-[19px] @4xl:block" />
          <LogoMark className="size-5 text-white @4xl:hidden" />
        </div>
        {navGroups(t).map(g=>(
          <div key={g.label}>
            <div className="mb-1 hidden px-2 text-[12px] font-semibold text-sidebar-muted @4xl:block">{g.label}</div>
            <ul className="grid gap-1">
              {g.items.map(it=>
                <li key={it.label} className={cn("flex items-center justify-center gap-2 rounded-lg px-2 py-1.5 text-[13px] @4xl:justify-start",it.on ? "bg-sidebar-accent text-white" : "text-sidebar-foreground/90")}>
                  <it.icon className="size-4" />
                  <span className="hidden @4xl:block">{it.label}</span>
                </li>
              )}
            </ul>
          </div>
        ))}
        <ul className="mt-auto grid gap-1 text-[13px] text-sidebar-foreground/90">
          {[
            { label: t("Extension Chrome", "Chrome extension"), icon: ExtensionIcon },
            { label: "Notifications", icon: NotificationsIcon },
            { label: t("Aide et feedback", "Help and feedback"), icon: AideIcon },
            { label: t("Paramètres", "Settings"), icon: ParametresIcon },
          ].map(it=>(
            <li key={it.label} className="flex items-center justify-center gap-2 px-2 py-1.5 @4xl:justify-start">
              <it.icon className="size-4" /><span className="hidden @4xl:block">{it.label}</span>
            </li>
          ))}
          <li className="mt-2 flex items-center justify-center gap-2 border-t border-sidebar-border px-2 pt-3 @4xl:justify-start">
            <span className="grid size-6 place-items-center rounded-full bg-brand-700 text-[12px] font-bold text-white">L</span>
            <span className="hidden text-white @4xl:block">Léa</span>
          </li>
        </ul>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-[12px] bg-[#f9faf8] p-3 text-foreground @sm:p-5 @3xl:gap-5 @3xl:p-6">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <div className="text-[22px] font-extrabold tracking-[-0.04em] @sm:text-[26px]">{t("Bonjour, Léa.", "Hello, Léa.")}</div>
            <div className="text-[13px] text-muted-foreground">{t("Tu as deux rendez-vous aujourd’hui.", "You have two meetings today.")}</div>
          </div>
          <div className="hidden items-center gap-2 text-[13px] font-semibold text-muted-foreground @3xl:flex"><CalendarDays size={15}/>{t("Jeudi 17 décembre", "Thursday, December 17")}</div>
        </div>

        <div className="grid flex-1 content-between gap-3 text-[13px] @sm:gap-4 @3xl:grid-cols-[minmax(0,1.58fr)_minmax(204px,1fr)] @3xl:grid-rows-[auto_1fr]">
          <div className="rounded-[var(--mk-card)] border bg-card p-4 @sm:p-5">
            <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-muted-foreground">
              {t("Prochain rendez-vous", "Next meeting")}
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700">{t("Dans 1 h", "In 1 hour")}</span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ebe9f5] text-[16px] font-bold text-[#4a4570]">ML</span>
              <div>
                <div className="text-[17px] font-bold tracking-tight">Manon Lambert</div>
                <div className="text-muted-foreground">Ligne Claire</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><Clock3 size={14} />{t("14 h 30", "2:30 pm")}</span>
              <span className="inline-flex items-center gap-1.5"><Image src="/landing/logos/google-meet.png" width={16} height={16} alt="" />Google Meet</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <span className="inline-flex items-center gap-1.5 font-bold text-brand-700"><Check size={16} />{t("Rendez-vous préparé", "Meeting ready")}</span>
              <span className="inline-flex items-center gap-2 rounded-[var(--mk-control)] border px-3 py-2 text-[12px] font-bold">
                {t("Revoir ma préparation", "Review preparation")} <ArrowRight size={14} />
              </span>
            </div>
          </div>

          <aside className="grid gap-4 @3xl:row-span-2 @3xl:content-start">
            <div className="rounded-[var(--mk-card)] border bg-card p-4 @sm:p-5">
              <div className="text-[15px] font-bold tracking-tight">{t("Résultats commerciaux","Sales results")}</div>
              <div className="text-[12px] text-muted-foreground">{t("90 derniers jours","Last 90 days")}</div>
              <dl className="mt-4 grid grid-cols-2 gap-3 tabular-nums @sm:grid-cols-3 @3xl:grid-cols-1">
                {[
                  [t("CA signé","Revenue signed"),t("6 300 €","€6,300")],
                  [t("Taux de closing","Close rate"),t("40 %","40%")],
                  [t("Contrats signés","Contracts signed"),"2"],
                ].map(([label, amount],i) => (
                  <div key={label} className={cn("border-t pt-3", i===2 && "hidden @sm:block")}>
                    <dt className="text-[12px] font-medium text-muted-foreground">{label}</dt>
                    <dd className="mt-0.5 text-[20px] leading-tight font-extrabold tracking-[-0.035em]">{amount}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="hidden rounded-[var(--mk-card)] border bg-card p-4 @3xl:block @4xl:p-5">
              <div className="text-[15px] font-bold tracking-tight">{t("Activité", "Activity")}</div>
              <div className="text-[12px] text-muted-foreground">{t("30 derniers jours", "Last 30 days")}</div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3"><span>{t("Rendez-vous", "Meetings")}</span><b>5</b></div>
            </div>
          </aside>

          <div className="rounded-[var(--mk-card)] border bg-card p-4 @sm:p-5">
            <div className="mb-2 text-[15px] font-bold tracking-tight">{t("Derniers rendez-vous", "Recent meetings")}</div>
            <ul className="divide-y">
              {recent.map(call=>(
                <li key={call.name} className="flex items-center gap-2 py-2.5 last:pb-0 @sm:gap-3">
                  <span className={cn("hidden size-9 shrink-0 place-items-center rounded-[var(--mk-control)] font-bold @sm:grid",call.color)}>{call.initials}</span>
                  <span className="flex flex-col"><b>{call.name}</b><span className="text-[12px] text-muted-foreground">{call.company}</span></span>
                  <span className="ml-auto hidden text-[12px] tabular-nums text-muted-foreground @sm:inline">{call.time}</span>
                  <span className={cn("ml-auto rounded-full px-2 py-1 text-[12px] font-semibold @sm:ml-0",call.color)}>{call.status}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Le mode Complet, avec la transcription synchronisée à la réplique en haut de la visio. */
function ExtensionPreview() {
  const t = useT();
  const transcript = [
    { who: "prospect", text: t("Je relis chaque livrable le soir. Ça devient intenable.", "I review every deliverable in the evening. It's becoming impossible.") },
    { who: "you", text: t("On pourrait travailler ensemble sur la délégation pendant six semaines.", "We could work on delegation together for six weeks.") },
    { who: "prospect", text: t("Ce n’est pas le bon moment. Je n’ai pas une journée à libérer.", "This isn't a good time. I can't set aside a whole day.") },
  ];

  return (
    <div
      role="img"
      aria-label={t(
        "Aperçu de l’extension en mode Complet. Manon manque de temps, le prompteur suggère de partir de sa réunion du lundi.",
        "Preview in full mode. Manon is short on time, so the prompter suggests starting with her Monday meeting.",
      )}
      className="flex min-w-0 flex-col overflow-hidden rounded-[12px] bg-[#f1f4f2]"
    >
      <div className="flex shrink-0 items-center gap-3 border-b border-black/[0.06] px-3 py-2">
        <span className="hidden gap-1.5 @sm:flex" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="hidden items-center gap-2.5 text-black/50 @sm:flex" aria-hidden="true">
          <ChevronLeft className="size-3.5" />
          <RotateCw className="size-3" />
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.06]">
          <Lock className="size-3 shrink-0" />
          <span className="truncate">meet.google.com · Ligne Claire</span>
        </span>
        <span className="rounded-md bg-brand-50 p-1 ring-1 ring-brand-100">
          <LogoMark className="size-3.5" />
        </span>
      </div>

      <div className="grid min-w-0 flex-1 grid-rows-[1fr_auto] @2xl:grid-cols-[minmax(0,1fr)_246px] @2xl:grid-rows-1 @4xl:grid-cols-[minmax(0,1fr)_284px] @5xl:grid-cols-[minmax(0,1fr)_325px]">
        <div className="flex min-w-0 flex-col bg-[#121714] p-2 @sm:p-3">
          <WebcamScene portrait={PORTRAITS.trainer + ".webp"} prospect="Manon Lambert" className="min-h-[368px] flex-1 rounded-[12px]" portraitClassName="top-[44%] h-[136%] @4xl:top-[40%]">
            <div className="absolute inset-x-2 top-3 flex flex-col items-center gap-2 @sm:inset-x-[5%]">
              <PrompterBar compact />
              <SuggestionCard className="max-w-[510px] p-3 @sm:p-4" topic={t("Disponibilité","Availability")} details={false}>
                {t(<>Partons de votre <Key>réunion du lundi</Key>. Quel dossier aimeriez-vous déléguer ?</>,<>Let’s start with your <Key>Monday meeting</Key>. Which task would you like to hand over?</>)}
              </SuggestionCard>
            </div>
          </WebcamScene>
        </div>

        <aside className="flex min-w-0 flex-col border-t border-black/[0.06] bg-white text-foreground @2xl:border-t-0 @2xl:border-l">
          <div className="hidden items-center gap-2 px-4 py-4 @2xl:flex">
            <Logo className="h-[18px]"/>
            <span className="ml-auto inline-flex items-center gap-1.5 text-[12px] font-bold text-[#8b5000]">
              <span className="size-1.5 rounded-full bg-current" />
              {t("Démo", "Demo")}
            </span>
            <Ellipsis size={17} />
          </div>
          <div className="grid grid-cols-2 border-b text-center text-[13px] font-bold">
            <span className="py-3 text-muted-foreground">Suggestions</span>
            <span className="border-b-2 border-brand-600 py-3">{t("Transcription", "Transcript")}</span>
          </div>
          <div className="grid gap-4 p-4 @4xl:gap-6 @4xl:p-5">
            {transcript.map((s, i) => (
              <div key={i} className={cn(
                "border-l-2 border-transparent pl-3 text-[13px] leading-relaxed @4xl:text-[14px]",
                s.who === "you" && "border-brand-400",
                i === 0 && "hidden @2xl:block"
              )}>
                <span className="mb-1 flex items-center gap-2 text-[12px] font-bold text-muted-foreground">
                  {s.who === "you" ? t("Toi", "You") : "Prospect"}
                  <span className="font-medium tabular-nums">04:{10 + 7*i}</span>
                </span>
                {s.text}
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
