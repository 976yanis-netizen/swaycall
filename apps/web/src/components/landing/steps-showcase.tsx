import { Check, ChevronDown } from "lucide-react";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { LogoMark } from "@/components/brand/logo";
import { DeepGreen, STORY } from "./scene-bits";

/*
 * « Opérationnel en 3 étapes » : trois cartes sombres côte à côte, chacune avec sa scène
 * produit en haut (aperçu illustratif) et son texte en bas. Tout est visible d'un coup :
 * pas d'onglet ni d'accordéon à manipuler.
 */

export type Step = { title: string; text: string };

export function StepsShowcase({ steps, heading }: { steps: Step[]; heading: React.ReactNode }) {
  const scenes = [<ProfileScene key="p" />, <PairScene key="e" />, <LaunchScene key="l" />];
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-[#06100c] px-5 py-12 text-white sm:rounded-[36px] sm:px-10 sm:py-16 lg:px-14">
      <DeepGreen glow="50% 0%" />
      <div className="relative">
        {heading}
        <ol className="mt-10 grid gap-3 sm:mt-12 md:grid-cols-3">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="flex flex-col overflow-hidden rounded-[24px] bg-[linear-gradient(180deg,#131f1a,#0b1310)] shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] ring-1 ring-white/[0.08]"
            >
              <div aria-hidden="true" className="relative h-[250px] overflow-hidden sm:h-[270px]">
                {scenes[i]}
              </div>
              <div className="flex flex-1 flex-col p-6 pt-5">
                <span className="text-[12px] font-bold tracking-[0.08em] text-brand-300 uppercase tabular-nums">Étape {i + 1}</span>
                <h3 className="mt-2 text-[19px] leading-[1.2] font-bold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-white/60">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-center text-[11.5px] text-white/40">Aperçus illustratifs, données d&apos;exemple</p>
      </div>
    </div>
  );
}

/** Lueur et trame communes aux scènes, pour un fond net et identique d'une carte à l'autre. */
function SceneBackdrop({ at = "50% 100%" }: { at?: string }) {
  return (
    <>
      <span className="absolute inset-0" style={{ background: `radial-gradient(60% 70% at ${at}, rgb(31 174 122 / 0.28), transparent 70%)` }} />
      <span className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] bg-size-[16px_16px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0f1915] to-transparent" />
    </>
  );
}

/** Étape 1 : la fiche du copilote qui se remplit avec tes réponses. */
function ProfileScene() {
  const rows = [
    { label: "Activité", value: "Atelier Nord, studio web" },
    { label: "Ce que tu vends", value: STORY.offer },
    { label: "Objectif", value: "Signer plus de projets" },
  ];
  return (
    <>
      <SceneBackdrop at="50% 0%" />
      <div className="absolute inset-x-6 top-7 rounded-[18px] bg-white p-1.5 text-foreground shadow-[0_30px_60px_-25px_rgb(0_0_0/0.9)]">
        <div className="flex items-center gap-2.5 px-2.5 py-2">
          <CopilotOrb size={28} state="ready" />
          <p className="min-w-0 flex-1 truncate text-[13px] font-bold">Copilote de Léa</p>
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-bold text-brand-700 tabular-nums ring-1 ring-brand-100">3/3</span>
        </div>
        <ul className="space-y-1">
          {rows.map((r) => (
            <li key={r.label} className="flex items-center gap-2.5 rounded-xl bg-background px-2.5 py-2">
              <span className="grid size-4 shrink-0 place-items-center rounded-full bg-brand-500 text-white">
                <Check className="size-2.5" strokeWidth={3.5} />
              </span>
              <div className="min-w-0">
                <p className="text-[10.5px] font-semibold text-muted-foreground">{r.label}</p>
                <p className="truncate text-[12.5px] font-semibold">{r.value}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/** Étape 2 : l'extension épinglée dans Chrome, associée au compte ; le logo est la source de lumière. */
function PairScene() {
  return (
    <>
      <SceneBackdrop at="78% 18%" />
      <div className="absolute inset-x-6 top-7 flex items-center gap-2 rounded-full bg-white/[0.06] py-1.5 pr-1.5 pl-3 ring-1 ring-white/10">
        <span className="flex gap-1">
          <span className="size-1.5 rounded-full bg-white/25" />
          <span className="size-1.5 rounded-full bg-white/25" />
          <span className="size-1.5 rounded-full bg-white/25" />
        </span>
        <span className="h-2 flex-1 rounded-full bg-white/[0.07]" />
        <span className="relative grid size-7 place-items-center rounded-full bg-brand-500/20 ring-1 ring-brand-400/50">
          <span className="absolute inset-0 rounded-full shadow-[0_0_28px_6px_rgb(63_197_148/0.55)]" />
          <LogoMark className="relative size-3.5 text-white" />
        </span>
      </div>
      <div className="absolute top-[86px] right-6 w-[min(250px,calc(100%-48px))] rounded-[18px] bg-white p-4 text-foreground shadow-[0_30px_60px_-25px_rgb(0_0_0/0.9)]">
        <p className="flex items-center gap-2 text-[13px] font-bold">
          <LogoMark className="size-3.5" />
          SwayCall
        </p>
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5 ring-1 ring-brand-100">
          <span className="size-2 rounded-full bg-brand-500 shadow-[0_0_10px_rgb(31_174_122/0.8)]" />
          <p className="text-[12.5px] font-bold text-brand-800">Extension connectée</p>
        </div>
      </div>
    </>
  );
}

/** Étape 3 : Google Meet, choix de la préparation et consentement avant l'écoute. */
function LaunchScene() {
  return (
    <>
      <span className="absolute inset-0 bg-[radial-gradient(70%_80%_at_25%_70%,#1d5a43,#0c1f18_80%)]" />
      <span className="absolute top-[58%] left-[22%] grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand-600 text-[22px] font-semibold text-white ring-4 ring-white/10">
        C
      </span>
      <span className="absolute bottom-5 left-5 text-[11.5px] font-semibold text-white/80">Prospect</span>
      <div className="absolute top-6 right-5 w-[min(220px,calc(100%-40px))] rounded-[16px] bg-white p-3.5 text-foreground shadow-[0_30px_60px_-20px_rgb(0_0_0/0.9)]">
        <p className="text-[12.5px] font-extrabold">Avant de démarrer</p>
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-background px-2.5 py-1.5 text-[11.5px] font-semibold ring-1 ring-border">
          <span className="truncate">Refonte du site · {STORY.prospect.split(",")[0]}</span>
          <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
        </div>
        <div className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug">
          <span className="mt-px grid size-3.5 shrink-0 place-items-center rounded bg-brand-600 text-white">
            <Check className="size-2.5" strokeWidth={3.5} />
          </span>
          J&apos;ai informé tous les participants
        </div>
        <span className="relative mt-3 flex items-center justify-center rounded-full bg-brand-900 py-2 text-[12px] font-bold text-white shadow-[0_0_24px_rgb(63_197_148/0.45)]">
          Démarrer l&apos;écoute
        </span>
      </div>
    </>
  );
}
