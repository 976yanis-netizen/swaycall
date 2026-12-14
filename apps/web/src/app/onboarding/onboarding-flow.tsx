"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  Compass,
  Gem,
  Handshake,
  HeartHandshake,
  LineChart,
  Loader2,
  MessageSquareQuote,
  Mic,
  MoreHorizontal,
  PanelRight,
  Presentation,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import {
  ACTIVITY_TYPES,
  MAIN_GOALS,
  type OnboardingStep,
} from "@swaycall/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FormAlert } from "@/components/forms/form-bits";
import { Logo } from "@/components/brand/logo";
import { ExtensionSetup } from "@/components/extension/extension-setup";
import { cn } from "@/lib/utils";
import { saveOnboardingStep, setOnboardingStep } from "./actions";
import { OnboardingShowcase } from "./onboarding-showcase";

// Icônes des choix : décoratives, le libellé reste la seule information.
const ACTIVITY_ICONS: Record<string, LucideIcon> = {
  agency: Building2,
  coaching: HeartHandshake,
  consulting: LineChart,
  freelance: Briefcase,
  closing: Handshake,
  other: MoreHorizontal,
};
const GOAL_ICONS: Record<string, LucideIcon> = {
  objections: ShieldCheck,
  closing: TrendingUp,
  discovery: Compass,
  confidence: Gem,
  coaching: Presentation,
  other: MoreHorizontal,
};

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

const STEPS: {
  key: Exclude<OnboardingStep, "done">;
  label: string;
  icon: typeof UserRound;
  optional: boolean;
}[] = [
  { key: "identity", label: "Toi", icon: UserRound, optional: false },
  { key: "company", label: "Ton activité", icon: Briefcase, optional: true },
  { key: "activity", label: "Ton domaine", icon: Sparkles, optional: true },
  {
    key: "offer",
    label: "Ce que tu vends",
    icon: MessageSquareQuote,
    optional: true,
  },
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
  const [index, setIndex] = useState(
    Math.max(
      0,
      STEPS.findIndex((s) => s.key === initialStep),
    ),
  );
  const [direction, setDirection] = useState<1 | -1>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const firstFieldRef = useRef<HTMLDivElement>(null);
  const step = STEPS[index]!;

  useEffect(() => {
    const el = firstFieldRef.current?.querySelector<HTMLElement>(
      "input, textarea, button[role='radio']",
    );
    el?.focus({ preventScroll: true });
  }, [index]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const payload = (): Record<string, unknown> => {
    switch (step.key) {
      case "identity":
        return { first_name: values.first_name, last_name: values.last_name };
      case "company":
        return { company_name: values.company_name, website: values.website };
      case "activity":
        return {
          activity_type: values.activity_type,
          activity_other:
            values.activity_type === "other" ? values.activity_other : "",
        };
      case "offer":
        return { offer_summary: values.offer_summary };
      case "goal":
        return {
          main_goal: values.main_goal,
          main_goal_other:
            values.main_goal === "other" ? values.main_goal_other : "",
        };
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

  const StepIcon = step.icon;

  return (
    <div className="min-h-svh bg-card lg:grid lg:h-svh lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-2 lg:bg-sidebar lg:p-2">
      <div className="flex min-h-svh flex-col bg-card px-6 py-6 sm:px-10 lg:min-h-0 lg:overflow-y-auto lg:rounded-[22px] lg:px-14 lg:py-8">
        <header className="flex items-center justify-between gap-4">
          <Logo />
          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-brand-500" />
            Tout reste modifiable ensuite
          </span>
        </header>
        <main className="mx-auto flex w-full max-w-[600px] flex-1 flex-col pt-10 pb-4 lg:pt-14">
          <div
            className="flex gap-1.5"
            role="progressbar"
            aria-valuenow={index + 1}
            aria-valuemin={1}
            aria-valuemax={STEPS.length}
            aria-label="Progression de la configuration"
          >
            {STEPS.map((s, i) => (
              <span
                key={s.key}
                className="h-1 flex-1 overflow-hidden rounded-full bg-secondary"
              >
                <span
                  className={cn(
                    "block h-full rounded-full transition-[width,background-color] duration-500 ease-out",
                    i < index
                      ? "w-full bg-brand-900"
                      : i === index
                        ? "w-full bg-brand-400"
                        : "w-0",
                  )}
                />
              </span>
            ))}
          </div>
          <p className="mt-3 flex items-center gap-2 text-[12.5px] font-semibold text-muted-foreground tabular-nums">
            <span className="text-foreground">
              {index + 1} sur {STEPS.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <StepIcon className="size-3.5" /> {step.label}
            </span>
            {step.optional && step.key !== "extension" && (
              <span className="font-medium text-muted-foreground/70">
                (facultatif)
              </span>
            )}
          </p>

          <form
            key={step.key}
            className={cn(
              "flex flex-1 flex-col",
              direction === 1
                ? "animate-in fade-in slide-in-from-right-4"
                : "animate-in fade-in slide-in-from-left-4",
              "duration-300",
            )}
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
                <StepShell
                  title="Faisons connaissance"
                  subtitle="Ton copilote s'adressera à toi par ton prénom."
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Prénom"
                      htmlFor="first_name"
                      error={errors.first_name}
                    >
                      <Input
                        id="first_name"
                        autoComplete="given-name"
                        className="h-12 rounded-xl px-4 text-[15px]"
                        value={values.first_name}
                        onChange={(e) => set("first_name", e.target.value)}
                        aria-invalid={!!errors.first_name}
                      />
                    </Field>
                    <Field
                      label="Nom"
                      htmlFor="last_name"
                      optional
                      error={errors.last_name}
                    >
                      <Input
                        id="last_name"
                        autoComplete="family-name"
                        className="h-12 rounded-xl px-4 text-[15px]"
                        value={values.last_name}
                        onChange={(e) => set("last_name", e.target.value)}
                      />
                    </Field>
                  </div>
                </StepShell>
              )}

              {step.key === "company" && (
                <StepShell
                  title="Parle-nous de ton activité"
                  subtitle="Le nom de ton entreprise ou de ton activité, et ton site si tu en as un."
                >
                  <div className="grid gap-4">
                    <Field
                      label="Entreprise ou activité"
                      htmlFor="company_name"
                      optional
                      error={errors.company_name}
                    >
                      <Input
                        id="company_name"
                        autoComplete="organization"
                        className="h-12 rounded-xl px-4 text-[15px]"
                        placeholder="Ex. Studio Nova"
                        value={values.company_name}
                        onChange={(e) => set("company_name", e.target.value)}
                      />
                    </Field>
                    <Field
                      label="Site internet"
                      htmlFor="website"
                      optional
                      error={errors.website}
                    >
                      <Input
                        id="website"
                        inputMode="url"
                        className="h-12 rounded-xl px-4 text-[15px]"
                        placeholder="monsite.fr"
                        value={values.website}
                        onChange={(e) => set("website", e.target.value)}
                        aria-invalid={!!errors.website}
                      />
                    </Field>
                  </div>
                </StepShell>
              )}

              {step.key === "activity" && (
                <StepShell
                  title="Quel est ton domaine d'activité ?"
                  subtitle="Ça nous aide à adapter le vocabulaire de ton copilote."
                >
                  <ChoiceGrid
                    name="Domaine d'activité"
                    variant="tile"
                    options={ACTIVITY_TYPES.map((a) => ({
                      value: a.value,
                      label: a.label,
                      icon: ACTIVITY_ICONS[a.value] ?? Sparkles,
                    }))}
                    value={values.activity_type}
                    onChange={(v) => set("activity_type", v)}
                  />
                  {values.activity_type === "other" && (
                    <div className="mt-4 animate-in fade-in">
                      <Field
                        label="Précise ton activité"
                        htmlFor="activity_other"
                        error={errors.activity_other}
                      >
                        <Input
                          id="activity_other"
                          className="h-12 rounded-xl px-4 text-[15px]"
                          value={values.activity_other}
                          onChange={(e) =>
                            set("activity_other", e.target.value)
                          }
                        />
                      </Field>
                    </div>
                  )}
                </StepShell>
              )}

              {step.key === "offer" && (
                <StepShell
                  title="Que vends-tu, en quelques mots ?"
                  subtitle="Une ou deux phrases suffisent. Tu pourras détailler tes offres plus tard."
                >
                  <Field
                    label="Ce que tu vends"
                    htmlFor="offer_summary"
                    optional
                    error={errors.offer_summary}
                  >
                    <Textarea
                      id="offer_summary"
                      rows={5}
                      className="resize-none rounded-xl px-4 py-3 text-[15px]"
                      placeholder="Ex. J'accompagne les cabinets de conseil à structurer leur acquisition LinkedIn, en 3 mois."
                      value={values.offer_summary}
                      onChange={(e) => set("offer_summary", e.target.value)}
                    />
                  </Field>
                </StepShell>
              )}

              {step.key === "goal" && (
                <StepShell
                  title="Qu'attends-tu avant tout de SwayCall ?"
                  subtitle="Ton copilote mettra l'accent sur ce qui compte pour toi."
                >
                  <ChoiceGrid
                    name="Objectif principal"
                    variant="row"
                    options={MAIN_GOALS.map((g) => ({
                      value: g.value,
                      label: g.label,
                      icon: GOAL_ICONS[g.value] ?? Target,
                    }))}
                    value={values.main_goal}
                    onChange={(v) => set("main_goal", v)}
                  />
                  {values.main_goal === "other" && (
                    <div className="mt-4 animate-in fade-in">
                      <Field
                        label="Dis-nous en plus"
                        htmlFor="main_goal_other"
                        error={errors.main_goal_other}
                      >
                        <Input
                          id="main_goal_other"
                          className="h-12 rounded-xl px-4 text-[15px]"
                          value={values.main_goal_other}
                          onChange={(e) =>
                            set("main_goal_other", e.target.value)
                          }
                        />
                      </Field>
                    </div>
                  )}
                </StepShell>
              )}

              {step.key === "extension" && (
                <StepShell
                  title="Ton copilote, directement dans Google Meet"
                  subtitle="L'extension Chrome affiche tes suggestions en temps réel pendant tes rendez-vous."
                >
                  <ul className="mb-6 grid gap-2.5 sm:grid-cols-3">
                    <Feature
                      icon={Mic}
                      title="Tu le démarres toi-même"
                      text="Rien n'est capté avant que tu lances ton copilote."
                    />
                    <Feature
                      icon={MessageSquareQuote}
                      title="Des suggestions courtes"
                      text="Objections, questions à poser, signaux d'achat."
                    />
                    <Feature
                      icon={Check}
                      title="Tout est retrouvé"
                      text="La transcription est enregistrée dans ton espace."
                    />
                  </ul>
                  <ExtensionSetup storeUrl={extensionStoreUrl} compact />
                </StepShell>
              )}
            </div>

            <div className="mt-10 flex items-center gap-3 border-t pt-6">
              {index > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-11 rounded-full px-5"
                  onClick={back}
                  disabled={pending}
                >
                  <ArrowLeft /> <span className="sr-only sm:not-sr-only">Retour</span>
                </Button>
              )}
              <div className="flex-1" />
              {step.optional && (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-muted-foreground"
                  onClick={() => go(true)}
                  disabled={pending}
                >
                  {step.key === "extension" ? "Plus tard" : "Passer"}
                </Button>
              )}
              <Button
                type="submit"
                size="lg"
                className="h-11 rounded-full px-5 sm:min-w-40 sm:px-6 font-semibold"
                disabled={pending}
              >
                {pending ? <Loader2 className="animate-spin" /> : null}
                {step.key === "extension"
                  ? "Accéder à mon espace"
                  : "Continuer"}
                {!pending && <ArrowRight />}
              </Button>
            </div>
          </form>
        </main>
      </div>
      <OnboardingShowcase values={values} current={step.key} />
    </div>
  );
}

function StepShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h1 className="mt-8 text-[32px] leading-[1.1] font-extrabold tracking-[-0.04em] text-balance sm:text-[36px]">
        {title}
      </h1>
      <p className="mt-3 mb-9 max-w-[480px] text-[15px] leading-relaxed text-muted-foreground">
        {subtitle}
      </p>
      {children}
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  text,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <li className="rounded-2xl border bg-secondary/40 p-4">
      <span className="grid size-8 place-items-center rounded-lg bg-brand-900 text-brand-300">
        <Icon className="size-4" />
      </span>
      <span className="mt-3 block text-[13.5px] font-bold">{title}</span>
      <span className="mt-0.5 block text-[12.5px] leading-snug text-muted-foreground">
        {text}
      </span>
    </li>
  );
}

/** Choix unique au clavier (flèches). La carte choisie passe en vert sombre, comme les tuiles phares de l'accueil. */
function ChoiceGrid({
  name,
  options,
  value,
  onChange,
  variant,
}: {
  name: string;
  options: { value: string; label: string; icon: LucideIcon }[];
  value: string | null;
  onChange: (v: string) => void;
  variant: "tile" | "row";
}) {
  return (
    <div
      role="radiogroup"
      aria-label={name}
      className={cn(
        "grid gap-2.5",
        variant === "tile" ? "grid-cols-2 sm:grid-cols-3" : "sm:grid-cols-2",
      )}
    >
      {options.map((o, i) => {
        const checked = value === o.value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked || (!value && i === 0) ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (
                ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(
                  e.key,
                )
              ) {
                e.preventDefault();
                const delta =
                  e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
                const nextOpt =
                  options[(i + delta + options.length) % options.length]!;
                onChange(nextOpt.value);
                const siblings =
                  e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                    "button[role='radio']",
                  );
                siblings?.[
                  (i + delta + options.length) % options.length
                ]?.focus();
              }
            }}
            className={cn(
              "group relative flex rounded-2xl border bg-card text-left outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              variant === "tile"
                ? "h-[118px] flex-col justify-between p-4"
                : "min-h-[68px] items-center gap-3.5 px-4 py-3 pr-11",
              checked
                ? "border-brand-900 bg-brand-900 text-white shadow-[0_14px_30px_-12px_rgb(12_58_43/0.55)]"
                : "hover:-translate-y-px hover:border-brand-300 hover:shadow-[0_10px_24px_-14px_rgb(12_58_43/0.35)]",
            )}
          >
            <span
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-xl transition-colors",
                checked
                  ? "bg-white/10 text-brand-300"
                  : "bg-brand-50 text-brand-700 group-hover:bg-brand-100",
              )}
            >
              <Icon className="size-[18px]" />
            </span>
            <span className="text-[14.5px] leading-snug font-bold tracking-[-0.01em]">
              {o.label}
            </span>
            <span
              className={cn(
                "absolute grid size-5 place-items-center rounded-full transition-all",
                variant === "tile"
                  ? "top-3.5 right-3.5"
                  : "top-1/2 right-4 -translate-y-1/2",
                checked
                  ? "scale-100 bg-brand-400 text-brand-900"
                  : "scale-90 border border-input",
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
