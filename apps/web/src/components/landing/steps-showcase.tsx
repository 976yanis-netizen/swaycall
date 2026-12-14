"use client";

import { useState } from "react";
import { Check, ChevronDown, MousePointerClick, Puzzle, RefreshCw, Rocket } from "lucide-react";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { DeepGreen, STORY } from "./scene-bits";

/*
 * « Opérationnel en 3 étapes » : à gauche le titre et trois lignes numérotées activables
 * (la première ouverte), à droite un seul grand écran qui change selon l'étape.
 * Sur mobile, l'écran de l'étape active s'insère sous son intitulé.
 */

export type Step = { title: string; text: string };
const ICONS = [Rocket, Puzzle, MousePointerClick];

export function StepsShowcase({ steps, heading }: { steps: Step[]; heading: React.ReactNode }) {
  const [active, setActive] = useState(0);

  return (
    <div className="relative overflow-hidden rounded-[28px] bg-[#06100c] text-white sm:rounded-[36px]">
      <DeepGreen glow="85% 40%" />
      <div className="relative grid gap-10 px-5 py-12 sm:px-10 sm:py-16 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-12 lg:px-14">
        <div>
          {heading}
          <ol className="mt-8 border-t border-white/10">
            {steps.map((s, i) => {
              const on = i === active;
              const Icon = ICONS[i];
              return (
                <li key={s.title} className="border-b border-white/10">
                  <h3>
                    <button
                      type="button"
                      id={`etape-${i}`}
                      aria-expanded={on}
                      aria-controls={`etape-panneau-${i}`}
                      onClick={() => setActive(i)}
                      className="flex w-full items-center gap-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300"
                    >
                      <span
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold tabular-nums ring-1 transition-colors",
                          on ? "bg-brand-400 text-brand-900 ring-brand-300" : "text-white/70 ring-white/20",
                        )}
                      >
                        {i + 1}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[16px] font-bold tracking-[-0.01em] transition-colors",
                          on ? "bg-white/[0.07] text-white ring-1 ring-white/12" : "text-white/70",
                        )}
                      >
                        {on && <span className="h-4 w-[3px] rounded-full bg-brand-400" />}
                        <Icon className="size-4 opacity-70" />
                        {s.title}
                      </span>
                      <ChevronDown className={cn("ml-auto size-4 text-white/40 transition-transform", on && "rotate-180")} />
                    </button>
                  </h3>
                  <div id={`etape-panneau-${i}`} role="region" aria-labelledby={`etape-${i}`} hidden={!on} className="pb-5 pl-12">
                    <p className="max-w-[380px] text-[14.5px] leading-relaxed text-white/65">{s.text}</p>
                    {/* Mobile : l'écran de l'étape s'insère ici */}
                    <div className="mt-5 lg:hidden">
                      <StepScreen index={i} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Grand écran (grand écran uniquement) */}
        <div className="hidden lg:block" aria-hidden="true">
          <div key={active} className="sc-fade-up">
            <StepScreen index={active} />
          </div>
          <p className="mt-3 text-center text-[11.5px] text-white/40">Aperçu illustratif, données d&apos;exemple</p>
        </div>
      </div>
    </div>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-white/[0.04] p-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_40px_80px_-30px_rgb(0_0_0/0.8)] ring-1 ring-white/10 backdrop-blur">
      <div className="relative min-h-[300px] overflow-hidden rounded-[16px] bg-[#0d1512] p-5 sm:min-h-[400px] sm:p-7">{children}</div>
    </div>
  );
}

function StepScreen({ index }: { index: number }) {
  if (index === 0) return <ProfileScreen />;
  if (index === 1) return <PairScreen />;
  return <LaunchScreen />;
}

/** Étape 1 : la fiche du copilote qui se remplit (aperçu de profil de l'onboarding). */
function ProfileScreen() {
  const rows = [
    { label: "Activité", value: "Atelier Nord, studio web" },
    { label: "Domaine", value: "Création de sites" },
    { label: "Ce que tu vends", value: STORY.offer },
    { label: "Objectif", value: "Signer plus de projets" },
  ];
  return (
    <Screen>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_60%_at_80%_0%,rgb(31_174_122/0.3),transparent_65%)]" />
      <p className="relative text-center text-[11px] font-bold tracking-[0.14em] text-brand-300/80 uppercase">Ce que ton copilote saura de toi</p>
      <div className="relative mx-auto mt-5 max-w-[380px] overflow-hidden rounded-[18px] bg-white/[0.05] ring-1 ring-white/10">
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
          <CopilotOrb size={36} state="ready" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-bold">Copilote de Léa</p>
            <p className="text-[11.5px] text-white/50">Se configure avec tes réponses</p>
          </div>
          <span className="rounded-full bg-brand-400/15 px-2 py-0.5 text-[11px] font-bold text-brand-300 tabular-nums">5/5</span>
        </div>
        <ul className="divide-y divide-white/[0.06]">
          {rows.map((r, i) => (
            <li key={r.label} className={cn("relative flex gap-3 px-4 py-3", i === 2 && "bg-brand-400/[0.07]")}>
              {i === 2 && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand-400" />}
              <span className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-brand-400 text-[#0d1512]">
                <Check className="size-3" strokeWidth={3} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-white/45">{r.label}</p>
                <p className="mt-0.5 text-[13px] leading-snug font-semibold text-white/90">{r.value}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Screen>
  );
}

/** Étape 2 : l'extension associée au compte (barre de navigateur + espace « Extension »). */
function PairScreen() {
  return (
    <Screen>
      <div className="flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5 ring-1 ring-white/10">
        <span className="flex gap-1">
          <span className="size-2 rounded-full bg-white/20" />
          <span className="size-2 rounded-full bg-white/20" />
          <span className="size-2 rounded-full bg-white/20" />
        </span>
        <span className="ml-2 flex-1 truncate text-[11.5px] text-white/45">Mon espace · Extension</span>
        <span className="relative grid size-7 place-items-center rounded-full bg-brand-400/15 ring-1 ring-brand-400/40">
          <span aria-hidden="true" className="absolute inset-0 rounded-full shadow-[0_0_22px_4px_rgb(63_197_148/0.55)]" />
          <LogoMark className="relative size-3.5 text-white" />
        </span>
      </div>
      <div className="mx-auto mt-8 max-w-[380px] rounded-[18px] bg-white p-5 text-foreground shadow-[0_30px_60px_-25px_rgb(0_0_0/0.8)]">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-900 text-white">
            <Puzzle className="size-5" />
          </span>
          <div>
            <p className="text-[14px] font-bold">Extension Chrome</p>
            <p className="text-[12px] text-muted-foreground">Ton copilote, directement dans tes rendez-vous Google Meet.</p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-brand-50 px-3.5 py-3 ring-1 ring-brand-100">
          <span className="size-2.5 rounded-full bg-brand-500 shadow-[0_0_10px_rgb(31_174_122/0.8)]" />
          <p className="text-[13px] font-bold text-brand-800">Extension connectée</p>
          <RefreshCw className="ml-auto size-3.5 text-brand-600" />
        </div>
      </div>
    </Screen>
  );
}

/** Étape 3 : lancement dans Meet, choix de la préparation et consentement. */
function LaunchScreen() {
  return (
    <Screen>
      <div className="absolute inset-0 bg-[radial-gradient(70%_70%_at_30%_60%,#1d5a43,#0e2c21_75%)]" />
      <span className="absolute top-[55%] left-[28%] grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand-600 text-[32px] font-semibold text-white">
        C
      </span>
      <span className="absolute bottom-4 left-5 text-[12px] font-semibold text-white">Prospect</span>
      <div className="relative ml-auto w-full max-w-[300px] rounded-[18px] bg-white p-4 text-foreground shadow-[0_30px_60px_-20px_rgb(0_0_0/0.8)]">
        <p className="flex items-center gap-2 text-[14px] font-extrabold">
          <LogoMark className="size-4" />
          Avant de démarrer
        </p>
        <label className="mt-3 block text-[11px] font-semibold text-muted-foreground">Préparation</label>
        <div className="mt-1 flex items-center justify-between rounded-xl bg-background px-3 py-2 text-[12.5px] font-semibold ring-1 ring-border">
          Refonte du site · {STORY.prospect.split(",")[0]}
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-[12px] leading-snug ring-1 ring-brand-100">
          <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded bg-brand-600 text-white">
            <Check className="size-3" strokeWidth={3} />
          </span>
          J&apos;ai informé tous les participants
        </div>
        <span className="mt-3 flex items-center justify-center rounded-full bg-brand-900 py-2.5 text-[13px] font-bold text-white">Démarrer l&apos;écoute</span>
      </div>
    </Screen>
  );
}
