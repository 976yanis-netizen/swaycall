"use client";

import { useEffect, useRef, useState } from "react";
import { Briefcase, Check, Building2, CalendarCheck, Lock, ShieldAlert, Target, UserRound } from "lucide-react";
import { DocumentIcon } from "@/components/brand/app-icons";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "./use-reduced-motion";
import { demoCall, PrompterBar, SuggestionCard, WebcamScene } from "./call-scene";
import type { T } from "./i18n";
import { useT } from "./locale-context";

/*
 * « Fonctionnalités » : trois entrées à gauche (avant, pendant, après l'appel), une scène par entrée à droite,
 * toutes dans le même cadre. Sélection au clic ou au clavier (flèches), « Copilote en direct » à l'ouverture.
 * Indépendant de la rotation App web / Extension.
 */

type FeatureKey = "prepare" | "live" | "after";

const features = (t: T): { key: FeatureKey; title: string; text: string; note?: string }[] => [
  {
    key: "prepare",
    title: t("Préparation d'appel", "Call preparation"),
    text: t(
      "Renseigne ton prospect, fixe ton objectif et prépare tes réponses aux objections avec ton copilote. Tu arrives en rendez-vous en sachant quoi aborder.",
      "Add your prospect, set your goal and prepare your objection handling with your copilot. You walk into the meeting knowing what to cover.",
    ),
  },
  {
    key: "live",
    title: t("Copilote en direct", "Live copilot"),
    text: t(
      "Pendant tes appels, SwayCall te souffle quoi dire pour répondre aux objections et garder le fil.",
      "During your calls, SwayCall whispers what to say to handle objections and keep the conversation on track.",
    ),
  },
  {
    key: "after",
    title: t("Suivi après l'appel", "After-call follow-up"),
    text: t(
      "Retrouve tes échanges, suis tes performances et repère ce que tu veux améliorer au prochain rendez-vous.",
      "Review your conversations, track your performance and spot what to improve for the next meeting.",
    ),
    // Ce qui existe aujourd'hui après l'appel : transcription et suggestions reçues. Le reste est à venir.
    note: t("Transcriptions disponibles · analyses bientôt", "Transcripts available · analysis coming soon"),
  },
];

export function FeatureShowcase({ heading }: { heading: React.ReactNode }) {
  const t = useT();
  const FEATURES = features(t);
  const [active, setActive] = useState(1);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let next: number | null = null;
    if (e.key in keys) next = (active + keys[e.key] + FEATURES.length) % FEATURES.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = FEATURES.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  const feature = FEATURES[active];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-start lg:gap-14">
      <div>
      {heading}
      <div role="tablist" aria-label={t("Fonctionnalités de SwayCall", "SwayCall features")} aria-orientation="vertical" onKeyDown={onKey} className="mt-8 grid gap-2 sm:mt-10">
        {FEATURES.map((f, i) => {
          const on = i === active;
          return (
            <button
              key={f.key}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`fonction-${f.key}`}
              aria-selected={on}
              aria-controls="fonction-scene"
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(i)}
              className={cn(
                "rounded-[16px] px-5 text-left transition-[background-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
                on
                  ? "bg-card py-4 shadow-[0_0_0_2px_rgb(13_20_17/0.14),0_10px_24px_-18px_rgb(13_40_30/0.45)]"
                  : "bg-secondary py-3.5 hover:bg-[color-mix(in_oklab,var(--secondary)_80%,var(--foreground)_6%)]",
              )}
            >
              <span className={cn("block text-[16px] font-bold tracking-[-0.01em]", on ? "text-foreground" : "text-muted-foreground")}>{f.title}</span>
              {on && <span className="mt-1 block text-[13.5px] leading-relaxed text-muted-foreground">{f.text}</span>}
              {on && f.note && (
                <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-[11.5px] font-semibold text-muted-foreground ring-1 ring-border">
                  <span className="size-1.5 rounded-full bg-[var(--sg-opportunity)]" />
                  {f.note}
                </span>
              )}
            </button>
          );
        })}
      </div>
      </div>

      {/* Même cadre pour les trois scènes : hauteur fixe, la scène se remplace sans décaler la page */}
      <div
        id="fonction-scene"
        role="tabpanel"
        aria-labelledby={`fonction-${feature.key}`}
        className="relative h-[500px] overflow-hidden rounded-[28px] lg:mt-12 bg-[linear-gradient(160deg,#17543f,#0f3d2e_60%,#0b2f23)] sm:h-[470px]"
      >
        <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(70%_60%_at_100%_0%,rgb(95_227_201/0.18),transparent_60%)]" />
        <div key={feature.key} className="sc-fade-up absolute inset-0">
          {feature.key === "prepare" && <PrepareScene />}
          {feature.key === "live" && <LiveScene />}
          {feature.key === "after" && <AfterScene />}
        </div>
      </div>
    </div>
  );
}

/* --- Avant : fiche de préparation remplie -------------------------------------------- */

function PrepareScene() {
  const t = useT();
  const DEMO_CALL = demoCall(t);
  const rows = [
    { icon: UserRound, k: t("Nom du prospect", "Prospect name"), v: DEMO_CALL.prospect },
    { icon: Building2, k: t("Entreprise", "Company"), v: DEMO_CALL.company },
    { icon: CalendarCheck, k: "Type", v: t("Découverte", "Discovery") },
    { icon: Briefcase, k: t("Offre concernée", "Related offer"), v: DEMO_CALL.offer },
  ];
  return (
    <div role="img" aria-label={t("Exemple de préparation d'appel pour Clara Martin, Atelier Nord", "Example call preparation for Clara Martin, Atelier Nord")} className="absolute inset-0 p-4 sm:p-7">
      <div className="h-full overflow-hidden rounded-[18px] bg-card p-4 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-900 text-white">
            <DocumentIcon className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-bold">
              {DEMO_CALL.prospect} · {DEMO_CALL.company}
            </p>
            <p className="text-[11.5px] text-muted-foreground">{t("Préparation d'appel", "Call preparation")}</p>
          </div>
          <span className="ml-auto shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 ring-1 ring-brand-100">{t("Prête", "Ready")}</span>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2">
          {rows.map((r) => (
            <div key={r.k} className="rounded-xl bg-background px-3 py-2 ring-1 ring-border">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                <r.icon className="size-3.5 text-brand-600" />
                {r.k}
              </dt>
              <dd className="mt-0.5 truncate text-[12.5px] font-semibold">{r.v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-2 rounded-xl bg-brand-50/70 px-3 py-2.5 ring-1 ring-brand-200">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-700">
            <Target className="size-3.5" />
            {t("Objectif de l'appel", "Call goal")}
          </p>
          <p className="mt-0.5 text-[13px] font-bold">{DEMO_CALL.goal}</p>
        </div>

        <div className="mt-2 hidden rounded-xl bg-background px-3 py-2.5 ring-1 ring-border sm:block sm:max-w-[58%]">
          <p className="text-[11px] font-semibold text-muted-foreground">{t("Contexte", "Context")}</p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed">
            {t(
              "Recommandée par un client. Le site actuel ne convertit plus, elle compare deux devis avant la fin du mois.",
              "Referred by a client. The current site no longer converts; she's comparing two quotes before the end of the month.",
            )}
          </p>
        </div>
      </div>

      {/* Encart de démonstration : objections de l'offre concernée, à anticiper */}
      <div className="absolute right-3 bottom-3 w-[min(290px,calc(100%-24px))] rounded-[18px] bg-[#11211a]/95 p-4 text-white shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/15 backdrop-blur-xl sm:right-5 sm:bottom-5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="size-4 text-[var(--sg-objection)]" />
          <p className="text-[13px] font-bold">{t("Objections à anticiper", "Objections to anticipate")}</p>
          <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-white/70">{t("Démo", "Demo")}</span>
        </div>
        <p className="mt-1 text-[11px] text-white/50">{t(`Depuis l'offre « ${DEMO_CALL.offer} »`, `From the “${DEMO_CALL.offer}” offer`)}</p>
        <ul className="mt-3 grid gap-1.5">
          {[DEMO_CALL.objection, t("Qu'est-ce qui est inclus après la mise en ligne ?", "What's included after launch?")].map((o) => (
            <li key={o} className="rounded-lg bg-white/[0.07] px-3 py-2 text-[12.5px] leading-snug font-semibold ring-1 ring-white/10" style={{ borderLeft: "3px solid var(--sg-objection)" }}>
              {t(`« ${o} »`, `“${o}”`)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* --- Pendant : visio avec le prompteur en haut au centre ----------------------------- */

function LiveScene() {
  const t = useT();
  return (
    <div
      role="img"
      aria-label={t(
        "Exemple : pendant la visio, le prompteur SwayCall propose une réplique face à une objection tarifaire",
        "Example: during the video call, the SwayCall prompter suggests a reply to a price objection",
      )} className="absolute inset-0 p-3 sm:p-6">
      {/* Cadre navigateur épuré */}
      <div className="flex h-full flex-col overflow-hidden rounded-[18px] bg-[#f1f4f2] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)]">
        <div className="flex shrink-0 items-center gap-2 px-3 py-2">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-[#ff5f57]" />
            <span className="size-2.5 rounded-full bg-[#febc2e]" />
            <span className="size-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="ml-2 flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11.5px] text-black/50 ring-1 ring-black/[0.06]">
            <Lock className="size-3 shrink-0" />
            <span className="truncate">
              {t("Rendez-vous découverte", "Discovery call")} · {demoCall(t).company}
            </span>
          </span>
        </div>
        <WebcamScene className="min-h-0 flex-1">
          <div className="absolute inset-x-2.5 top-2.5 flex flex-col items-center gap-2 sm:inset-x-[9%] sm:top-3.5">
            <PrompterBar compact />
            <SuggestionCard details={false} className="max-w-[460px]" />
          </div>
        </WebcamScene>
      </div>
    </div>
  );
}

/* --- Après : suivi commercial, les lignes apparaissent une à une ----------------------- */

const deals = (t: T) =>
  [
    { name: t("Refonte du site", "Website redesign"), company: "Atelier Nord", amount: t("3 500 €", "€3,500"), status: t("Signé", "Signed"), tone: "won" },
    { name: t("Identité visuelle", "Brand identity"), company: "Maison Créative", amount: t("2 800 €", "€2,800"), status: t("À relancer", "Follow up"), tone: "follow" },
    { name: t("Refonte e-commerce", "E-commerce redesign"), company: "Studio Rivage", amount: t("5 000 €", "€5,000"), status: t("Refusé", "Declined"), tone: "lost" },
  ] as const;

const TONES = {
  won: "bg-[#e7f6ee] text-[#17794f] ring-[#bfe6d0]",
  follow: "bg-[#fff4df] text-[#97620a] ring-[#f3dcae]",
  lost: "bg-[#fdecec] text-[#b4443f] ring-[#f5cdcb]",
} as const;

/** Les trois lignes, puis la notification. */
const STEPS = 3 + 1;

function AfterScene() {
  const t = useT();
  const DEALS = deals(t);
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  // Mouvement réduit : tout s'affiche directement.
  const shown = reduced ? STEPS : step;

  // Apparition successive, ~150 ms d'intervalle, à chaque activation de l'entrée.
  useEffect(() => {
    if (reduced) return;
    const timers = Array.from({ length: STEPS }, (_, i) => window.setTimeout(() => setStep(i + 1), 180 + i * 150));
    return () => timers.forEach(window.clearTimeout);
  }, [reduced]);

  return (
    <div className="absolute inset-0 flex flex-col p-4 sm:p-7">
      <div className="mt-auto rounded-[18px] bg-card p-2 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] sm:p-3">
        <div className="flex items-baseline justify-between px-2 pt-1 pb-2.5">
          <p className="text-[13.5px] font-bold">{t("Devis envoyés", "Quotes sent")}</p>
          <p className="text-[11.5px] text-muted-foreground">{t("Ce mois-ci", "This month")}</p>
        </div>
        <ul className="grid gap-1.5">
          {DEALS.map((d, i) => (
            <li
              key={d.company}
              className={cn(
                "grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_96px] rounded-xl bg-background px-3 py-3 ring-1 ring-border transition-[opacity,transform] duration-300 ease-out sm:gap-5 sm:px-4",
                i < shown ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
              )}
            >
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-bold">{d.name}</p>
                <p className="truncate text-[12px] text-muted-foreground">{d.company}</p>
              </div>
              <p className="text-right text-[14.5px] font-extrabold tracking-[-0.01em] tabular-nums">{d.amount}</p>
              <span className={cn("justify-self-end rounded-full px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap ring-1", TONES[d.tone])}>{d.status}</span>
            </li>
          ))}
        </ul>
      </div>
      {/* Notification claire, intégrée au cadre, après les lignes */}
      <div
        className={cn(
          "mt-3 flex items-center gap-3 self-end rounded-2xl bg-white/95 py-2.5 pr-4 pl-2.5 shadow-[0_20px_40px_-20px_rgb(0_0_0/0.6)] transition-[opacity,transform] duration-300 ease-out",
          shown > DEALS.length ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        )}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e7f6ee] text-[#17794f]">
          <Check className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-bold">{t("Atelier Nord a signé le devis", "Atelier Nord signed the quote")}</p>
          <p className="truncate text-[11.5px] text-muted-foreground">{t("Refonte du site · 3 500 €", "Website redesign · €3,500")}</p>
        </div>
      </div>
      <p className="mt-auto pt-4 text-center text-[11.5px] font-medium text-white/60">{t("Exemple de suivi commercial · données fictives", "Example sales tracking · fictional data")}</p>
    </div>
  );
}
