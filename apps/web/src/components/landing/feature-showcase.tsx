"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { AudioLines, Check, ChevronRight, CalendarDays, Clock3 } from "lucide-react";
import { OffresIcon } from "@/components/brand/app-icons";
import { cn } from "@/lib/utils";
import { Key, PrompterBar, SuggestionCard, WebcamScene } from "./call-scene";
import { PORTRAITS } from "./scene-bits";
import type { T } from "./i18n";
import { useT } from "./locale-context";

type FeatureKey = "prepare" | "live" | "after";

const features = (t: T): { key: FeatureKey; title: string; text: string; note?: string }[] => [
  {
    key: "prepare",
    title: t("Avant l'appel", "Before the call"),
    text: t(
      "Tu arrives sans plan précis ? Renseigne ton prospect et ton objectif : SwayCall te prépare les questions à poser et les objections à anticiper.",
      "Add your prospect, set your goal and prepare your objection handling with your copilot.",
    ),
  },
  {
    key: "live",
    title: t("Pendant l'appel", "During the call"),
    text: t(
      "Ton prospect dit « c'est trop cher » et tu bloques ? Le prompteur t'affiche quoi répondre, en haut de ton écran.",
      "During your calls, SwayCall whispers what to say to handle objections and keep the conversation on track.",
    ),
  },
  {
    key: "after",
    title: t("Après l'appel", "After the call"),
    text: t(
      "Le devis traîne et la relance part trop tard ? Retrouve ton échange et suis tes ventes pour savoir qui relancer.",
      "Review your conversations, track your performance and spot what to improve for the next meeting.",
    ),
    // Ce qui existe aujourd'hui après l'appel : transcription et suggestions reçues. Le reste est à venir.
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
    <div className="mk-editorial">
      <div>
        {heading}
        <div role="tablist" aria-label={t("Fonctionnalités de SwayCall", "SwayCall features")} aria-orientation="vertical" onKeyDown={onKey}
          className="mt-8 grid border-y border-[var(--mk-line)] divide-y divide-[var(--mk-line)]">
          {FEATURES.map((f, i) => {
            const on = i === active;
            return (
              <button
                key={f.key}
                ref={(el) => { tabs.current[i] = el; }}
                type="button"
                role="tab"
                id={"fonction-" + f.key}
                aria-selected={on}
                aria-controls="fonction-scene"
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(i)}
                className={cn(
                  "group grid cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-x-3 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:gap-x-4",
                  on ? "text-foreground" : "text-[var(--mk-muted)] hover:text-[var(--mk-accent)]",
                )}
              >
                <span className={cn("grid size-8 place-items-center rounded-full text-[13px] font-bold transition-colors",on ? "bg-brand-900 text-white" : "bg-secondary group-hover:bg-brand-100")}>0{i + 1}</span>
                <span className="text-[17px] font-bold tracking-[-0.02em] sm:text-[18px]">{f.title}</span>
                <ChevronRight className={cn("size-[18px] motion-safe:transition-transform",on && "rotate-90 text-brand-700")} />
                {on && (
                  // La hauteur de la description suit la plus longue, même sur mobile et en anglais.
                  <span className="col-start-2 col-end-4 mt-2 grid text-[14px] leading-relaxed text-pretty text-[var(--mk-muted)] sm:text-[15px]">
                    {FEATURES.map(item => (
                      <span key={item.key} aria-hidden={item !== f} className={cn("col-start-1 row-start-1", item === f ? "sc-fade-up" : "invisible")}>
                        {item.text}
                        {item.note && <span className="mt-1 block text-[12px] font-semibold text-brand-700">{item.note}</span>}
                      </span>
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Une cellule commune conserve la hauteur de la scène la plus grande à chaque largeur. */}
      <div
        id="fonction-scene"
        role="tabpanel"
        aria-labelledby={"fonction-" + feature.key}
        className="@container grid min-w-0 overflow-hidden rounded-[var(--mk-radius)]"
      >
        {FEATURES.map((f,i) => (
          <div key={f.key} inert={i !== active}
            className={cn("col-start-1 row-start-1 grid min-h-[440px] min-w-0 place-items-center p-4 @sm:p-7 @lg:min-h-[464px]",
              i === active ? "sc-fade-up" : "invisible",
              f.key === "live" ? "bg-[radial-gradient(ellipse_at_10%_5%,#2c5948,transparent_72%)] bg-[#0b211c]" :
              f.key === "after" ? "bg-[linear-gradient(120deg,#dcece6,#eef7f4_56%,#ddece7)]" : "bg-[linear-gradient(125deg,#edeae2,#faf9f5_65%,#ede8dd)]"
            )}
          >
            {f.key === "prepare" && <PrepareScene />}
            {f.key === "live" && <LiveScene />}
            {f.key === "after" && <AfterScene active={i === active} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function Prospect() {
  const t = useT();
  return (
    <div className="flex items-center gap-3">
      <Image src={PORTRAITS.founder + "-avatar.webp"} alt="" width={44} height={44} unoptimized className="rounded-full bg-secondary" />
      <div>
        <div className="text-[16px] font-bold tracking-tight">Hugo Bernard</div>
        <div className="text-[13px] text-muted-foreground">{t("Fondateur", "Founder")} · Studio Silex</div>
      </div>
    </div>
  );
}

export function PrepareScene() {
  const t = useT();
  const rows = [
    [t("Offre concernée", "Related offer"),t("Campagne de lancement", "Launch campaign")],
    [t("Objectif de l’appel", "Call goal"),t("Fixer le nombre de rendez-vous à obtenir avant le salon.", "Set a target for meetings ahead of the trade show.")],
    [t("Question à poser", "Discovery question"),t("Combien de demandes avez-vous reçues ce mois-ci ?", "How many inquiries did you get this month?")],
  ];
  return (
    <div className="w-full max-w-[470px]">
      <div className="rounded-[var(--mk-card)] bg-card p-4 text-foreground shadow-[var(--mk-shadow)] ring-1 ring-black/[0.06] @sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Prospect />
          <span className="inline-flex items-center gap-1 text-[12px] font-bold text-brand-700">
            <Check className="size-4" /> {t("Prête", "Ready")}
          </span>
        </div>
        <div className="mb-4 flex items-center gap-3 text-[12px] font-semibold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" />{t("Découverte", "Discovery")}</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="size-4" />30 min</span>
          <span className="ml-auto">{t("Exemple", "Example")}</span>
        </div>
        <dl className="grid gap-3 border-t border-border pt-3">
          {rows.map(([label, text])=>(
            <div key={label}>
              <dt className="text-[12px] font-medium text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 text-[14px] leading-snug font-semibold">{text}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 rounded-[var(--mk-control)] bg-[#fff4eb] px-3 py-2">
          <div className="text-[12px] font-bold text-[#98401a]">{t("Objection à anticiper", "Objection to anticipate")}</div>
          <div className="mt-0.5 text-[14px] font-semibold">{t("« Vous pouvez juste me chiffrer la campagne ? »", "“Can you just give me a quote?”")}</div>
        </div>
      </div>
    </div>
  );
}

function LiveScene() {
  const t = useT();
  return (
    <div className="w-full max-w-[560px] text-white">
      <div className="mb-4 flex items-center justify-between gap-2 text-[13px] font-semibold text-white/85">
        <span className="flex items-center gap-2">
          <Image src="/landing/logos/google-meet.png" alt="" width={18} height={18} />
          Studio Silex
        </span>
      </div>
      <div className="grid grid-cols-[32%_1fr] items-stretch overflow-hidden rounded-[var(--mk-card)] bg-black/20 text-white shadow-sm ring-1 ring-white/15 @sm:grid-cols-[41%_1fr]">
        <WebcamScene portrait={PORTRAITS.founder + ".webp"} selfView={false} showControls={false} portraitClassName="top-[11%] h-[118%] @sm:h-[145%]" className="min-h-36 @sm:min-h-48" />
        <div className="flex flex-col justify-center gap-2 p-3 @sm:gap-3 @sm:p-5">
          <div className="flex items-center gap-2 text-[13px] font-bold text-brand-200"><AudioLines size={17} /> Hugo Bernard</div>
          <div className="text-[14px] leading-snug font-medium text-pretty @sm:text-[17px]">
            {t("Notre site attire du monde, mais on a peu de demandes.", "Our site gets traffic but very few inquiries.")}
          </div>
          <span className="flex items-center gap-1.5 border-t border-white/15 pt-2 text-[12px] font-medium text-white/80">
            <OffresIcon className="size-3.5" />
            {t("Campagne de lancement", "Launch campaign")}
          </span>
        </div>
      </div>
      <div className="relative -mt-2 flex flex-col items-center gap-2 @sm:mx-5">
        <PrompterBar compact />
        <SuggestionCard label={t("Découverte", "Discovery")} topic={t("Objectif du salon", "Trade show goal")} type="question" details={false}>
          {t(<>Combien de <Key>rendez-vous</Key> aimeriez-vous obtenir avant le salon ?</>,<>How many <Key>meetings</Key> would you like to book before the trade show?</>)}
        </SuggestionCard>
      </div>
    </div>
  );
}

function AfterScene({ active }: { active: boolean }) {
  const t = useT();
  const deals = [
    { name:"Studio Silex", offer:t("Campagne de lancement","Launch campaign"), amount:t("3 500 €","€3,500"), status:t("Signé","Signed"), tone:"bg-[#e7f6ee] text-[#17734f]" },
    { name:"Maison Créative", offer:t("Identité visuelle","Brand identity"), amount:t("2 800 €","€2,800"), status:t("À relancer","Follow up"), tone:"bg-[#fff4df] text-[#865100]" },
    { name:"Studio Rivage", offer:t("Refonte e-commerce","E-commerce redesign"), amount:t("5 000 €","€5,000"), status:t("Refusé","Declined"), tone:"bg-[#fdecec] text-[#ac3935]" },
  ];
  return (
    <div className="w-full max-w-[500px]">
      <div className="overflow-hidden rounded-[var(--mk-card)] bg-card px-4 pb-7 text-foreground shadow-[var(--mk-shadow)] ring-1 ring-black/[0.06] @sm:px-6">
        <div className="flex items-baseline justify-between gap-2 pt-5 pb-3">
          <div className="text-[16px] font-bold tracking-tight">{t("Devis envoyés", "Quotes sent")}</div>
          <div className="text-[12px] text-muted-foreground">{t("Ce mois-ci", "This month")}</div>
        </div>
        <ul className="divide-y border-y">
          {deals.map((d, i) => (
            <li
              key={d.name}
              style={{animationDelay:i * 100 + "ms"}}
              className={cn("grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-0.5 py-3 @sm:grid-cols-[minmax(0,1fr)_auto_92px]",active && "sc-fade-up")}
            >
              <span className="text-[14px] font-bold">{d.name}</span>
              <span className="text-right text-[14px] font-bold tabular-nums">{d.amount}</span>
              <span className={cn("justify-self-end rounded-full px-2 py-1 text-[12px] font-bold whitespace-nowrap @sm:row-span-2 @sm:col-start-3 @sm:row-start-1", d.tone)}>{d.status}</span>
              <span className="col-start-1 row-start-2 text-[12px] text-muted-foreground @sm:col-span-2">{d.offer}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={cn("relative -mt-3 ml-auto flex w-fit max-w-full items-center gap-3 rounded-[var(--mk-card)] bg-brand-900 px-4 py-3 text-white shadow-[var(--mk-shadow)] @sm:mr-4", active && "sc-fade-up [animation-delay:300ms]")}>
        <Check className="size-6 rounded-full bg-white/10 p-1 text-brand-200" />
        <div>
          <div className="text-[13px] font-bold">{t("Studio Silex a signé le devis", "Studio Silex signed the quote")}</div>
          <div className="text-[12px] text-white/80">{t("Campagne de lancement · 3 500 €", "Launch campaign · €3,500")}</div>
        </div>
      </div>
    </div>
  );
}
