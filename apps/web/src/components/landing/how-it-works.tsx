"use client";

import { useEffect, useRef, useState } from "react";
import { Briefcase, Check, History, LifeBuoy, Mic, MonitorSpeaker, Puzzle, UserRound, Video } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "./use-reduced-motion";
import type { T } from "./i18n";
import { useT } from "./locale-context";

/*
 * « Comment ça marche » : liste d'étapes collante à gauche, grandes cartes en dégradé vert à droite.
 * L'étape active suit la carte visible au défilement ; un clic fait défiler jusqu'à la carte.
 * Chaque carte montre un fait du produit (nombre d'étapes, sources captées…) ou un exemple étiqueté.
 */

type Step = {
  key: string;
  nav: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
  scene: React.ReactNode;
};

const steps = (t: T): Step[] => [
  {
    key: "activite",
    nav: t("Ton activité", "Your business"),
    icon: UserRound,
    title: t("Présente ton activité", "Describe your business"),
    text: t(
      "Quelques questions sur ce que tu vends et à qui. Ton copilote apprend ton offre, et tu reprends là où tu t'étais arrêté.",
      "A few questions about what you sell and to whom. Your copilot learns your offer, and you pick up where you left off.",
    ),
    scene: <ActivityScene />,
  },
  {
    key: "offres",
    nav: t("Tes offres", "Your offers"),
    icon: Briefcase,
    title: t("Prépare tes offres et tes objections", "Prepare your offers and objections"),
    text: t(
      "Ajoute tes arguments et tes réponses aux objections une fois. Ton copilote les ressort au bon moment.",
      "Add your arguments and objection responses once. Your copilot brings them up at the right moment.",
    ),
    scene: <OfferScene />,
  },
  {
    key: "extension",
    nav: t("L'extension", "The extension"),
    icon: Puzzle,
    title: t("Installe l'extension", "Install the extension"),
    text: t(
      "Ajoute-la à Chrome et connecte-la à ton compte en un clic, sans ressaisir de mot de passe.",
      "Add it to Chrome and connect it to your account in one click, without typing your password again.",
    ),
    scene: <ExtensionScene />,
  },
  {
    key: "rendez-vous",
    nav: t("Ton rendez-vous", "Your meeting"),
    icon: Video,
    title: t("Lance ton rendez-vous", "Start your meeting"),
    text: t(
      "Ouvre Google Meet, choisis ta préparation, valide le consentement. Le micro et l'onglet de la réunion sont captés séparément.",
      "Open Google Meet, pick your preparation, confirm consent. Your mic and the meeting tab are captured separately.",
    ),
    scene: <MeetingScene />,
  },
  {
    key: "aide",
    nav: t("Le copilote", "The copilot"),
    icon: LifeBuoy,
    title: t("Reçois la bonne réplique", "Get the right reply"),
    text: t(
      "Face à une objection, la réplique à dire s'affiche en haut de ta réunion. Bloqué ? Le bouton « Aide » en propose une, sans rien taper.",
      "When an objection comes up, what to say appears at the top of your meeting. Stuck? The “Help” button suggests one, no typing needed.",
    ),
    scene: <HelpScene />,
  },
  {
    key: "apres",
    nav: t("Après l'appel", "After the call"),
    icon: History,
    title: t("Retrouve ton appel", "Review your call"),
    text: t(
      "La transcription et les suggestions reçues t'attendent dans ton espace. L'audio brut n'est jamais conservé.",
      "The transcript and the suggestions you received are waiting in your workspace. Raw audio is never stored.",
    ),
    scene: <AfterScene />,
  },
];

export function HowItWorks() {
  const t = useT();
  const STEPS = steps(t);
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const cards = useRef<(HTMLElement | null)[]>([]);

  // Étape active = carte qui traverse le milieu de l'écran.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    cards.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const go = (i: number) => {
    setActive(i);
    cards.current[i]?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-14">
      <nav aria-label={t("Étapes", "Steps")} className="hidden lg:block">
        <ul className="sticky top-28 grid gap-1">
          {STEPS.map((s, i) => {
            const on = i === active;
            return (
              <li key={s.key}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={on ? "step" : undefined}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400",
                    on ? "bg-white/[0.07] font-semibold text-white" : "text-white/55 hover:text-white/85",
                  )}
                >
                  <s.icon className={cn("size-4 shrink-0", on ? "text-brand-400" : "text-white/45")} />
                  {s.nav}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <ol className="grid gap-14 sm:gap-20">
        {STEPS.map((s, i) => (
          <li
            key={s.key}
            ref={(el) => {
              cards.current[i] = el;
            }}
            data-index={i}
            className="scroll-mt-28"
          >
            {/* Grande carte en dégradé, scène produit au centre */}
            <div className="relative h-[350px] overflow-hidden rounded-[20px] bg-[linear-gradient(135deg,#0d3a2a_0%,#13684b_38%,#2fae82_72%,#bdf3df_100%)] sm:h-[380px]">
              <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_60%_at_100%_100%,rgb(230_255_245/0.55),transparent_70%)]" />
              <div className="absolute inset-0 grid place-items-center px-5">{s.scene}</div>
            </div>
            <div className="mt-6 grid gap-2 sm:grid-cols-2 sm:gap-8">
              <h3 className="text-[18px] leading-snug font-semibold tracking-[-0.01em] text-white">
                <span className="mr-2 text-[13px] font-semibold text-brand-400 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </h3>
              <p className="text-[14px] leading-relaxed text-white/55">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* --- Pièces communes : carte sombre, en-tête, grand chiffre, pastille flottante ----------- */

function Panel({ children, badge, className }: { children: React.ReactNode; badge?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative w-full max-w-[400px]", className)}>
      {badge && (
        <span className="absolute -top-3.5 right-4 z-10 inline-flex items-center gap-1.5 rounded-[10px] bg-[#0b1611] px-3 py-1.5 text-[12px] font-medium text-white/90 shadow-[0_10px_24px_-10px_rgb(0_0_0/0.6)] ring-1 ring-white/10 sm:-right-6">
          {badge}
        </span>
      )}
      <div className="rounded-[16px] bg-[#0b1611]/[0.94] p-5 text-white shadow-[0_30px_60px_-24px_rgb(0_0_0/0.7)] ring-1 ring-white/[0.08] backdrop-blur sm:p-6">{children}</div>
    </div>
  );
}

function Head({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <p className="flex items-center gap-2.5 text-[13px] font-medium text-white/85">
      <span className="grid size-6 place-items-center rounded-md bg-white text-[#0b1611]">{icon}</span>
      {label}
    </p>
  );
}

function Big({ value, label }: { value: string; label: string }) {
  return (
    <>
      <p className="mt-4 text-[38px] leading-none font-semibold tracking-[-0.03em] sm:text-[44px]">{value}</p>
      <p className="mt-2 text-[12.5px] text-white/55">{label}</p>
    </>
  );
}

/* --- Scènes -------------------------------------------------------------------------- */

function ActivityScene() {
  const t = useT();
  return (
    <Panel badge={<><Check className="size-3.5 text-brand-400" /> {t("Reprise là où tu t'étais arrêté", "Picks up where you left off")}</>}>
      <Head icon={<LogoMark className="size-3.5" />} label={t("Configuration du copilote", "Copilot setup")} />
      <Big value={t("6 étapes", "6 steps")} label={t("toi, activité, domaine, offre, objectif, extension", "you, business, field, offer, goal, extension")} />
      <div className="mt-6 grid grid-cols-6 gap-1.5" aria-hidden="true">
        {[1, 1, 1, 1, 0, 0].map((on, i) => (
          <span key={i} className={cn("h-2 rounded-full", on ? "bg-brand-400" : "bg-white/10")} />
        ))}
      </div>
    </Panel>
  );
}

function OfferScene() {
  const t = useT();
  return (
    <Panel badge={<><span className="size-1.5 rounded-full bg-brand-400" /> {t("Offre principale · exemple", "Main offer · example")}</>}>
      <Head icon={<Briefcase className="size-3.5" />} label={t("Refonte du site + suivi 3 mois", "Website redesign + 3-month follow-up")} />
      <Big value="3" label={t("objections préparées avec leur réponse", "objections prepared with their response")} />
      <ul className="mt-5 grid gap-1.5 text-[12.5px]" aria-hidden="true">
        {[
          t("J'ai reçu un devis moins cher.", "I got a cheaper quote."),
          t("Je dois en parler à mon associé.", "I need to talk to my partner."),
          t("On verra après les fêtes.", "Let's see after the holidays."),
        ].map((o) => (
          <li key={o} className="truncate rounded-lg bg-white/[0.05] px-3 py-1.5 text-white/75 ring-1 ring-white/[0.06]" style={{ borderLeft: "3px solid var(--sg-objection)" }}>
            {t(`« ${o} »`, `“${o}”`)}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ExtensionScene() {
  const t = useT();
  return (
    <Panel badge={<><span className="size-1.5 rounded-full bg-brand-400" /> {t("Sans mot de passe", "No password")}</>}>
      <Head icon={<Puzzle className="size-3.5" />} label={t("Extension Chrome", "Chrome extension")} />
      <Big value={t("1 clic", "1 click")} label={t("pour la connecter à ton compte", "to connect it to your account")} />
      <div className="mt-5 flex items-center gap-2 rounded-full bg-white/[0.05] py-1.5 pr-1.5 pl-3 ring-1 ring-white/[0.08]" aria-hidden="true">
        <span className="flex gap-1">
          <span className="size-1.5 rounded-full bg-white/30" />
          <span className="size-1.5 rounded-full bg-white/30" />
          <span className="size-1.5 rounded-full bg-white/30" />
        </span>
        <span className="h-1.5 flex-1 rounded-full bg-white/10" />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-2.5 py-1 text-[11.5px] font-semibold text-brand-300 ring-1 ring-brand-400/40">
          <LogoMark className="size-3" />
          {t("Extension connectée", "Extension connected")}
        </span>
      </div>
    </Panel>
  );
}

function MeetingScene() {
  const t = useT();
  return (
    <Panel badge={<><Check className="size-3.5 text-brand-400" /> {t("J'ai informé tous les participants", "I've informed all participants")}</>}>
      {/* eslint-disable-next-line @next/next/no-img-element -- petite icône statique */}
      <Head icon={<img src="/landing/logos/google-meet.png" alt="" width={14} height={14} className="size-3.5 object-contain" />} label="Google Meet" />
      <Big value={t("2 sources", "2 sources")} label={t("captées séparément, après ton accord", "captured separately, after your consent")} />
      <div className="mt-5 grid grid-cols-2 gap-2" aria-hidden="true">
        {[
          { icon: Mic, label: t("Micro", "Mic"), who: t("Toi", "You") },
          { icon: MonitorSpeaker, label: t("Onglet", "Tab"), who: t("Ton prospect", "Your prospect") },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-white/[0.05] px-3 py-2.5 ring-1 ring-white/[0.06]">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-brand-300">
              <s.icon className="size-3.5" />
              {s.label}
            </p>
            <p className="mt-0.5 text-[11.5px] text-white/50">{s.who}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function HelpScene() {
  const t = useT();
  return (
    <Panel badge={<><span className="size-1.5 rounded-full bg-[var(--sg-objection)]" /> {t("Objection · exemple", "Objection · example")}</>}>
      <Head icon={<LogoMark className="size-3.5" />} label={t("Prompteur", "Prompter")} />
      <Big value={t("1 bouton", "1 button")} label={t("« Aide » : une suggestion, sans rien taper", "“Help”: a suggestion, no typing")} />
      <div className="mt-5 rounded-xl bg-white px-3.5 py-2.5 text-[#1c2420]" aria-hidden="true">
        <p className="flex items-center gap-1.5 text-[11px]">
          <span className="size-1.5 rounded-full bg-[var(--sg-objection)]" />
          <span className="font-bold text-[var(--sg-objection)]">{t("À dire", "Say")}</span>
          <span className="text-black/45">· {t("Objection tarifaire", "Price objection")}</span>
        </p>
        <p className="mt-1 text-[13px] leading-snug font-semibold">
          {t(
            "« Qu'est-ce que cet autre devis inclut pour le suivi après la mise en ligne ? »",
            "“What does that other quote include for support after launch?”",
          )}
        </p>
      </div>
    </Panel>
  );
}

function AfterScene() {
  const t = useT();
  return (
    <Panel badge={<><span className="size-1.5 rounded-full bg-brand-400" /> {t("Audio brut jamais stocké", "Raw audio never stored")}</>}>
      <Head icon={<History className="size-3.5" />} label={t("Rendez-vous · exemple", "Meeting · example")} />
      <Big value={t("2 onglets", "2 tabs")} label={t("la transcription et les suggestions reçues", "the transcript and the suggestions received")} />
      <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-white/[0.06] p-1 text-[12px] font-semibold" aria-hidden="true">
        <span className="rounded-full bg-white py-1.5 text-center text-[#0b1611]">{t("Transcription", "Transcript")}</span>
        <span className="py-1.5 text-center text-white/55">Suggestions</span>
      </div>
    </Panel>
  );
}
