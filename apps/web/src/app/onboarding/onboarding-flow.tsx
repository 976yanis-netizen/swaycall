"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  Loader2,
  MessageSquareQuote,
  Mic,
  PanelRight,
  Sparkles,
  Target,
  UserRound,
} from "lucide-react";
import { ACTIVITY_TYPES, MAIN_GOALS, type OnboardingStep } from "@swaycall/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FormAlert } from "@/components/forms/form-bits";
import { Logo } from "@/components/brand/logo";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { ExtensionSetup } from "@/components/extension/extension-setup";
import { cn } from "@/lib/utils";
import { saveOnboardingStep, setOnboardingStep } from "./actions";

type Values = {
  first_name: string;
  last_name: string;
  company_name: string;
  website: string;
  activity_type: string | null;
  activity_other: string;
  offer_summary: string;
  main_goal: string | null;
  main_goal_other: string;
};

const STEPS: { key: Exclude<OnboardingStep, "done">; label: string; icon: typeof UserRound; optional: boolean }[] = [
  { key: "identity", label: "Toi", icon: UserRound, optional: false },
  { key: "company", label: "Ton activité", icon: Briefcase, optional: true },
  { key: "activity", label: "Ton domaine", icon: Sparkles, optional: true },
  { key: "offer", label: "Ce que tu vends", icon: MessageSquareQuote, optional: true },
  { key: "goal", label: "Ton objectif", icon: Target, optional: true },
  { key: "extension", label: "L'extension", icon: PanelRight, optional: true },
];

export function OnboardingFlow({
  initial,
  initialStep,
  extensionStoreUrl,
}: {
  initial: Values;
  initialStep: Exclude<OnboardingStep, "done">;
  extensionStoreUrl: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(initial);
  const [index, setIndex] = useState(Math.max(0, STEPS.findIndex((s) => s.key === initialStep)));
  const [direction, setDirection] = useState<1 | -1>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const firstFieldRef = useRef<HTMLDivElement>(null);
  const step = STEPS[index]!;

  useEffect(() => {
    const el = firstFieldRef.current?.querySelector<HTMLElement>("input, textarea, button[role='radio']");
    el?.focus({ preventScroll: true });
  }, [index]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((v) => ({ ...v, [key]: value }));

  const payload = (): Record<string, unknown> => {
    switch (step.key) {
      case "identity":
        return { first_name: values.first_name, last_name: values.last_name };
      case "company":
        return { company_name: values.company_name, website: values.website };
      case "activity":
        return { activity_type: values.activity_type, activity_other: values.activity_type === "other" ? values.activity_other : "" };
      case "offer":
        return { offer_summary: values.offer_summary };
      case "goal":
        return { main_goal: values.main_goal, main_goal_other: values.main_goal === "other" ? values.main_goal_other : "" };
      default:
        return {};
    }
  };

  const go = (skip: boolean) => {
    setErrors({});
    setFormError(null);
    startTransition(async () => {
      const result = await saveOnboardingStep(step.key, payload(), skip);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        if (!result.fieldErrors) setFormError(result.error);
        return;
      }
      if (step.key === "extension") {
        router.replace("/accueil");
        router.refresh();
        return;
      }
      setDirection(1);
      setIndex((i) => i + 1);
    });
  };

  const back = () => {
    if (index === 0) return;
    setDirection(-1);
    setErrors({});
    setFormError(null);
    const prev = STEPS[index - 1]!;
    setIndex(index - 1);
    void setOnboardingStep(prev.key);
  };

  const progress = ((index + 1) / STEPS.length) * 100;

  return (
    <div className="flex min-h-svh flex-col bg-[radial-gradient(80%_50%_at_50%_0%,var(--brand-50),transparent_70%)]">
      <header className="flex h-16 items-center justify-between px-6 sm:px-10">
        <Logo />
        <span className="text-[13px] font-semibold text-muted-foreground tabular-nums">
          Étape {index + 1} sur {STEPS.length}
        </span>
      </header>
      <div className="mx-auto w-full max-w-xl px-6">
        <div
          className="h-1 overflow-hidden rounded-full bg-brand-100"
          role="progressbar"
          aria-valuenow={index + 1}
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-label="Progression de la configuration"
        >
          <div className="h-full rounded-full bg-brand-600 transition-[width] duration-500 ease-out" style={{ width: `${progress}%` }} />
        </div>
        <ol className="mt-3 hidden justify-between sm:flex">
          {STEPS.map((s, i) => (
            <li key={s.key} className={cn("text-[11.5px] font-semibold", i <= index ? "text-brand-700" : "text-muted-foreground/70")}>
              {s.label}
            </li>
          ))}
        </ol>
      </div>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-6 pt-12 pb-10">
        <form
          key={step.key}
          className={cn("flex flex-1 flex-col", direction === 1 ? "animate-in fade-in slide-in-from-right-4" : "animate-in fade-in slide-in-from-left-4", "duration-300")}
          onSubmit={(e) => {
            e.preventDefault();
            go(false);
          }}
        >
          <div ref={firstFieldRef} className="flex-1">
            {formError && (
              <div className="mb-6">
                <FormAlert>{formError}</FormAlert>
              </div>
            )}
            {step.key === "identity" && (
              <StepShell title="Faisons connaissance" subtitle="Ton copilote s'adressera à toi par ton prénom.">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Prénom" htmlFor="first_name" error={errors.first_name}>
                    <Input id="first_name" autoComplete="given-name" className="h-11" value={values.first_name} onChange={(e) => set("first_name", e.target.value)} aria-invalid={!!errors.first_name} />
                  </Field>
                  <Field label="Nom" htmlFor="last_name" optional error={errors.last_name}>
                    <Input id="last_name" autoComplete="family-name" className="h-11" value={values.last_name} onChange={(e) => set("last_name", e.target.value)} />
                  </Field>
                </div>
              </StepShell>
            )}

            {step.key === "company" && (
              <StepShell title="Parle-nous de ton activité" subtitle="Le nom de ton entreprise ou de ton activité, et ton site si tu en as un.">
                <div className="grid gap-4">
                  <Field label="Entreprise ou activité" htmlFor="company_name" optional error={errors.company_name}>
                    <Input id="company_name" autoComplete="organization" className="h-11" placeholder="Ex. Studio Nova" value={values.company_name} onChange={(e) => set("company_name", e.target.value)} />
                  </Field>
                  <Field label="Site internet" htmlFor="website" optional error={errors.website}>
                    <Input id="website" inputMode="url" className="h-11" placeholder="monsite.fr" value={values.website} onChange={(e) => set("website", e.target.value)} aria-invalid={!!errors.website} />
                  </Field>
                </div>
              </StepShell>
            )}

            {step.key === "activity" && (
              <StepShell title="Quel est ton domaine d'activité ?" subtitle="Ça nous aide à adapter le vocabulaire de ton copilote.">
                <ChoiceGrid
                  name="Domaine d'activité"
                  options={ACTIVITY_TYPES.map((a) => ({ value: a.value, label: a.label }))}
                  value={values.activity_type}
                  onChange={(v) => set("activity_type", v)}
                />
                {values.activity_type === "other" && (
                  <div className="mt-4 animate-in fade-in">
                    <Field label="Précise ton activité" htmlFor="activity_other" error={errors.activity_other}>
                      <Input id="activity_other" className="h-11" value={values.activity_other} onChange={(e) => set("activity_other", e.target.value)} />
                    </Field>
                  </div>
                )}
              </StepShell>
            )}

            {step.key === "offer" && (
              <StepShell title="Que vends-tu, en quelques mots ?" subtitle="Une ou deux phrases suffisent. Tu pourras détailler tes offres plus tard.">
                <Field label="Ce que tu vends" htmlFor="offer_summary" optional error={errors.offer_summary}>
                  <Textarea
                    id="offer_summary"
                    rows={5}
                    className="resize-none text-[15px]"
                    placeholder="Ex. J'accompagne les cabinets de conseil à structurer leur acquisition LinkedIn, en 3 mois."
                    value={values.offer_summary}
                    onChange={(e) => set("offer_summary", e.target.value)}
                  />
                </Field>
              </StepShell>
            )}

            {step.key === "goal" && (
              <StepShell title="Qu'attends-tu avant tout de SwayCall ?" subtitle="Ton copilote mettra l'accent sur ce qui compte pour toi.">
                <ChoiceGrid
                  name="Objectif principal"
                  columns={1}
                  options={MAIN_GOALS.map((g) => ({ value: g.value, label: g.label }))}
                  value={values.main_goal}
                  onChange={(v) => set("main_goal", v)}
                />
                {values.main_goal === "other" && (
                  <div className="mt-4 animate-in fade-in">
                    <Field label="Dis-nous en plus" htmlFor="main_goal_other" error={errors.main_goal_other}>
                      <Input id="main_goal_other" className="h-11" value={values.main_goal_other} onChange={(e) => set("main_goal_other", e.target.value)} />
                    </Field>
                  </div>
                )}
              </StepShell>
            )}

            {step.key === "extension" && (
              <StepShell title="Ton copilote, directement dans Google Meet" subtitle="L'extension Chrome affiche tes suggestions en temps réel pendant tes rendez-vous.">
                <div className="mb-6 overflow-hidden rounded-2xl border bg-card shadow-sm">
                  <div className="flex items-center gap-4 border-b bg-[radial-gradient(100%_120%_at_0%_0%,var(--brand-50),transparent_60%)] p-5">
                    <CopilotOrb size={44} state="live" />
                    <div>
                      <p className="text-[14px] font-bold">Copilote SwayCall</p>
                      <p className="text-[12.5px] text-muted-foreground">Overlay flottant ou panneau latéral de Chrome</p>
                    </div>
                  </div>
                  <ul className="grid gap-3 p-5 text-[13.5px]">
                    <Feature icon={Mic} title="Tu le démarres toi-même" text="Rien n'est capté tant que tu n'as pas lancé ton copilote." />
                    <Feature icon={MessageSquareQuote} title="Des suggestions courtes, au bon moment" text="Objections, questions à poser, signaux d'achat." />
                    <Feature icon={Check} title="Tout est retrouvé après l'appel" text="La transcription est enregistrée dans ton espace." />
                  </ul>
                </div>
                <ExtensionSetup storeUrl={extensionStoreUrl} compact />
              </StepShell>
            )}
          </div>

          <div className="mt-10 flex items-center gap-3">
            {index > 0 && (
              <Button type="button" variant="ghost" onClick={back} disabled={pending}>
                <ArrowLeft /> Retour
              </Button>
            )}
            <div className="flex-1" />
            {step.optional && (
              <Button type="button" variant="ghost" className="text-muted-foreground" onClick={() => go(true)} disabled={pending}>
                {step.key === "extension" ? "Plus tard" : "Passer"}
              </Button>
            )}
            <Button type="submit" size="lg" className="h-11 min-w-36 font-semibold" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}
              {step.key === "extension" ? "Accéder à mon espace" : "Continuer"}
              {!pending && <ArrowRight />}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}

function StepShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.035em] text-balance">{title}</h1>
      <p className="mt-2 mb-8 text-[15px] leading-relaxed text-muted-foreground">{subtitle}</p>
      {children}
    </div>
  );
}

function Feature({ icon: Icon, title, text }: { icon: typeof Mic; title: string; text: string }) {
  return (
    <li className="flex gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
        <Icon className="size-4" />
      </span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-muted-foreground">{text}</span>
      </span>
    </li>
  );
}

function ChoiceGrid({
  name,
  options,
  value,
  onChange,
  columns = 2,
}: {
  name: string;
  options: { value: string; label: string }[];
  value: string | null;
  onChange: (v: string) => void;
  columns?: 1 | 2;
}) {
  return (
    <div role="radiogroup" aria-label={name} className={cn("grid gap-2.5", columns === 2 && "sm:grid-cols-2")}>
      {options.map((o, i) => {
        const checked = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked || (!value && i === 0) ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key)) {
                e.preventDefault();
                const delta = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
                const nextOpt = options[(i + delta + options.length) % options.length]!;
                onChange(nextOpt.value);
                const siblings = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button[role='radio']");
                siblings?.[(i + delta + options.length) % options.length]?.focus();
              }
            }}
            className={cn(
              "flex h-12 items-center justify-between rounded-xl border bg-card px-4 text-left text-[14px] font-semibold shadow-xs transition-all outline-none hover:border-brand-300 hover:bg-brand-50/40 focus-visible:ring-2 focus-visible:ring-ring",
              checked && "border-brand-500 bg-brand-50 text-brand-800 ring-1 ring-brand-500",
            )}
          >
            {o.label}
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full border transition-colors",
                checked ? "border-brand-600 bg-brand-600 text-white" : "border-input",
              )}
            >
              {checked && <Check className="size-3" strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
