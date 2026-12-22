"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, Pencil, Plus, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { PageContainer, PageHeader } from "@/components/app/page";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { FormAlert } from "@/components/forms/form-bits";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/server/action-result";
import { cn } from "@/lib/utils";

/** Même gabarit de champ que l'onboarding. */
export const QUESTION_INPUT = "h-12 rounded-xl px-4 text-[15px]";
export const QUESTION_TEXTAREA = "resize-none rounded-xl px-4 py-3 text-[15px]";

export interface Question<V> {
  key: string;
  /** Nom court, dans la progression et sur la fiche. */
  label: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  required?: boolean;
  /** Champs modifiés par la question : sert à retrouver celle qui porte une erreur. */
  fields: (keyof V & string)[];
  /** Ce que l'utilisateur a répondu, tel qu'affiché sur la fiche. Vide = sans réponse. */
  answers: { label?: string; text: string }[];
  content: React.ReactNode;
}

export interface QuestionHelpers<V> {
  values: V;
  set: <K extends keyof V>(key: K, value: V[K]) => void;
  errors: Record<string, string>;
}

interface Props<V> {
  /** Absent à la création : la fiche est créée à la première réponse, puis mise à jour à chaque question. */
  id?: string;
  initial: V;
  questions: (h: QuestionHelpers<V>) => Question<V>[];
  create: (values: V) => Promise<ActionResult<{ id: string }>>;
  update: (id: string, values: V) => Promise<ActionResult>;
  /** Page de la liste ; la fiche est à `${listHref}/${id}`. */
  listHref: string;
  listLabel: string;
  heading: (values: V) => string;
  finishLabel: string;
  sheet: { eyebrow: string; pending: string; done: string; note: string };
  /** Actions de la fiche (supprimer, dupliquer…). */
  actions?: React.ReactNode;
  /** Contenu au-dessus des réponses, sur la fiche. */
  children?: React.ReactNode;
}

/**
 * Création et modification question par question, comme l'onboarding.
 * Une fiche existante s'ouvre sur ses réponses ; chacune se modifie seule, et les questions restantes s'enchaînent.
 */
export function QuestionEditor<V extends object>(props: Props<V>) {
  const { initial, listHref, listLabel, heading, finishLabel, sheet } = props;
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [id, setId] = useState(props.id);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [pending, startTransition] = useTransition();
  const fieldsRef = useRef<HTMLDivElement>(null);

  const questions = props.questions({
    values,
    set: (key, value) => {
      setValues((v) => ({ ...v, [key]: value }));
      // Le message disparaît dès que l'utilisateur corrige.
      setErrors((e) => ({ ...e, [key]: "" }));
    },
    errors,
  });
  const creating = !props.id;
  // Questions à parcourir (toutes à la création, une seule ou les manquantes ensuite) ; null = fiche affichée.
  const [run, setRun] = useState<{ keys: string[]; at: number } | null>(creating ? { keys: questions.map((q) => q.key), at: 0 } : null);
  const currentKey = run?.keys[run.at];
  const question = questions.find((q) => q.key === currentKey);

  useEffect(() => {
    if (!currentKey) return;
    fieldsRef.current?.querySelector<HTMLElement>("input, textarea, button[role='radio'][tabindex='0']")?.focus({ preventScroll: true });
  }, [currentKey]);

  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const clearErrors = () => {
    setErrors({});
    setFormError(null);
  };

  const open = (keys: string[]) => {
    clearErrors();
    setDirection(1);
    setRun({ keys, at: 0 });
  };

  const goTo = (at: number) => {
    if (!run || at === run.at) return;
    clearErrors();
    setDirection(at > run.at ? 1 : -1);
    setRun({ ...run, at });
  };

  /** Enregistre puis avance ; `finish` termine sans passer par les questions suivantes. */
  const submit = (finish: boolean) => {
    if (!run || pending) return;
    clearErrors();
    const last = finish || run.at === run.keys.length - 1;
    startTransition(async () => {
      let savedId = id;
      const blank = questions.every((q) => q.answers.length === 0);
      // Avant la création : une réponse préremplie compte, et une question obligatoire doit être vérifiée.
      if (savedId ? dirty : dirty || last || !blank || question?.required) {
        if (last && blank && !question?.required) {
          setFormError("Réponds à au moins une question pour enregistrer.");
          return;
        }
        const snapshot = values;
        const result = savedId ? await props.update(savedId, snapshot) : await props.create(snapshot);
        if (!result.ok) {
          const byField = Object.fromEntries(Object.entries(result.fieldErrors ?? {}).map(([k, v]) => [k.split(".")[0]!, v]));
          setErrors(byField);
          // L'erreur peut venir d'une autre question (valeur préremplie par l'agenda) : on y ramène l'utilisateur.
          const faulty = questions.find((q) => q.fields.some((f) => byField[f]));
          if (!faulty) setFormError(result.error);
          else if (faulty.key !== currentKey) {
            const at = run.keys.indexOf(faulty.key);
            setRun(at >= 0 ? { ...run, at } : { keys: [faulty.key], at: 0 });
          }
          return;
        }
        if (!savedId) {
          savedId = (result.data as { id: string }).id;
          setId(savedId);
        }
        setSaved(snapshot);
      }
      if (!last) {
        setDirection(1);
        setRun({ ...run, at: run.at + 1 });
      } else if (creating) {
        toast.success("C'est enregistré.");
        router.replace(`${listHref}/${savedId}`);
      } else {
        toast.success("Modifications enregistrées.");
        setRun(null);
      }
    });
  };

  const back = () => {
    if (!run) return;
    if (run.at > 0) return goTo(run.at - 1);
    // Première question d'une modification : on annule et on retrouve la fiche telle qu'enregistrée.
    clearErrors();
    setValues(saved);
    setRun(null);
  };

  const listLink = (
    <Link href={listHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" /> {listLabel}
    </Link>
  );

  if (!run || !question) {
    const missing = questions.filter((q) => q.answers.length === 0);
    return (
      <PageContainer width="narrow">
        <div className="mb-6 flex items-center justify-between gap-4">
          {listLink}
          {props.actions}
        </div>
        <PageHeader title={heading(values)} />
        {missing.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-[#0d1512] bg-[radial-gradient(90%_140%_at_90%_0%,rgb(31_174_122/0.34),transparent_65%)] px-5 py-4 text-white">
            <CopilotOrb size={40} state="ready" />
            <div className="min-w-[200px] flex-1">
              <p className="text-[15px] font-bold">
                {missing.length === 1 ? "Il reste une question" : `Il reste ${missing.length} questions`}
              </p>
              <p className="text-[13px] text-white/60">Plus ton copilote en sait, plus ses suggestions tombent juste.</p>
            </div>
            <Button type="button" className="rounded-full bg-brand-400 font-semibold text-brand-900 hover:bg-brand-300" onClick={() => open(missing.map((q) => q.key))}>
              Compléter <ArrowRight />
            </Button>
          </div>
        )}
        {props.children}
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
          {questions.map((q) => {
            const answered = q.answers.length > 0;
            const Icon = q.icon;
            return (
              <li key={q.key}>
                <button
                  type="button"
                  onClick={() => open([q.key])}
                  className="group flex w-full items-start gap-4 px-5 py-4 text-left outline-none transition-colors hover:bg-brand-50/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", answered ? "bg-brand-50 text-brand-700" : "bg-secondary text-muted-foreground")}>
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-muted-foreground">{q.label}</span>
                    {answered ? (
                      q.answers.map((a, i) => (
                        <span key={i} className="mt-0.5 block text-[15px] leading-relaxed font-medium break-words whitespace-pre-line">
                          {a.label && <span className="text-muted-foreground">{a.label} : </span>}
                          {a.text}
                        </span>
                      ))
                    ) : (
                      <span className="mt-0.5 block text-[15px] text-muted-foreground/80">Pas encore de réponse</span>
                    )}
                  </span>
                  <span className="mt-1.5 inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-brand-700">
                    {answered ? <Pencil className="size-3.5" /> : <Plus className="size-3.5" />}
                    <span className="sr-only @md:not-sr-only">{answered ? "Modifier" : "Répondre"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </PageContainer>
    );
  }

  const count = run.keys.length;
  const last = run.at === count - 1;
  const empty = question.answers.length === 0;
  const QuestionIcon = question.icon;
  const answeredCount = questions.filter((q) => q.answers.length > 0).length;

  return (
    <main
      id="contenu"
      className="grid min-h-[calc(100svh-78px)] w-full grid-cols-[minmax(0,1fr)] gap-2 p-2 @4xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)]"
    >
      <div className="flex flex-col px-4 pt-4 pb-4 @2xl:px-10">
        <div className="flex min-h-9 items-center justify-between gap-4">
          {listLink}
          {creating && run.at > 0 && (
            <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => submit(true)} disabled={pending}>
              Terminer plus tard
            </Button>
          )}
        </div>
        <div className="mx-auto flex w-full max-w-[600px] flex-1 flex-col pt-8 @4xl:pt-10">
          {count > 1 && (
            <div className="mb-3 flex gap-1.5" role="progressbar" aria-valuenow={run.at + 1} aria-valuemin={1} aria-valuemax={count} aria-label="Progression des questions">
              {run.keys.map((key, i) => (
                <span key={key} className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                  <span
                    className={cn(
                      "block h-full rounded-full transition-[width,background-color] duration-500 ease-out",
                      i < run.at ? "w-full bg-brand-900" : i === run.at ? "w-full bg-brand-400" : "w-0",
                    )}
                  />
                </span>
              ))}
            </div>
          )}
          <p className="flex items-center gap-2 text-[12.5px] font-semibold text-muted-foreground tabular-nums">
            {count > 1 && (
              <>
                <span className="whitespace-nowrap text-foreground">
                  {run.at + 1} sur {count}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="inline-flex items-center gap-1.5">
              <QuestionIcon className="size-3.5" /> {question.label}
            </span>
            {!question.required && <span className="font-medium text-muted-foreground/70">(facultatif)</span>}
          </p>

          <form
            key={question.key}
            className={cn("flex flex-1 flex-col duration-300 animate-in fade-in", direction === 1 ? "slide-in-from-right-4" : "slide-in-from-left-4")}
            onSubmit={(e) => {
              e.preventDefault();
              submit(false);
            }}
          >
            <div ref={fieldsRef} className="flex-1">
              <h1 className="mt-7 text-[30px] leading-[1.1] font-extrabold tracking-[-0.04em] text-balance @2xl:text-[36px]">{question.title}</h1>
              <p className="mt-3 mb-8 max-w-[480px] text-[15px] leading-relaxed text-pretty text-muted-foreground">{question.subtitle}</p>
              {formError && (
                <div className="mb-6">
                  <FormAlert>{formError}</FormAlert>
                </div>
              )}
              {question.content}
            </div>

            <div className="mt-10 flex items-center gap-3 border-t pt-6">
              {(run.at > 0 || !creating) && (
                <Button type="button" variant="outline" size="lg" className="h-11 rounded-full px-5" onClick={back} disabled={pending}>
                  {run.at > 0 ? (
                    <>
                      <ArrowLeft /> <span className="sr-only @md:not-sr-only">Retour</span>
                    </>
                  ) : (
                    "Annuler"
                  )}
                </Button>
              )}
              <div className="flex-1" />
              <Button
                type="submit"
                size="lg"
                // Sans réponse, le bouton dit ce qu'il fait vraiment : passer la question.
                variant={empty && !last && !question.required ? "outline" : "default"}
                className="h-11 rounded-full px-5 font-semibold @md:min-w-40 @md:px-6"
                disabled={pending}
              >
                {pending && <Loader2 className="animate-spin" />}
                {last ? (creating ? finishLabel : "Enregistrer") : empty && !question.required ? "Passer" : "Continuer"}
                {!pending && (last ? <Check /> : <ArrowRight />)}
              </Button>
            </div>
          </form>
        </div>
      </div>

      <aside className="relative hidden overflow-hidden rounded-[10px] bg-[#0d1512] text-white @4xl:block" aria-label={sheet.eyebrow}>
        {/* Même lueur et même trame que l'onboarding */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_60%_at_80%_0%,rgb(31_174_122/0.34),transparent_65%),radial-gradient(70%_50%_at_0%_100%,rgb(95_227_201/0.10),transparent_70%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_60%_30%,black_10%,transparent_70%)] bg-[size:44px_44px]" />
        <div className="relative mx-auto flex h-full w-full max-w-[420px] flex-col justify-center px-6 py-8">
          <p className="text-center text-[11px] font-bold tracking-[0.14em] text-brand-300/80 uppercase">{sheet.eyebrow}</p>
          <div className="mt-5 overflow-hidden rounded-[20px] bg-white/[0.05] shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_30px_60px_rgb(0_0_0/0.4)] ring-1 ring-white/10">
            <div className="flex items-center gap-3.5 border-b border-white/[0.08] px-5 py-4">
              <CopilotOrb size={40} state={answeredCount === questions.length ? "live" : "ready"} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold tracking-[-0.01em]">{heading(values)}</p>
                <p className="text-[12px] text-white/50">{answeredCount === questions.length ? sheet.done : sheet.pending}</p>
              </div>
              <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[11px] font-bold text-white/60 tabular-nums">
                {answeredCount}/{questions.length}
              </span>
            </div>
            <ul className="divide-y divide-white/[0.06]">
              {questions.map((q) => {
                const active = q.key === question.key;
                const answered = q.answers.length > 0;
                return (
                  <li key={q.key} className={cn("relative flex gap-3 px-5 py-2.5 transition-colors duration-300", active && "bg-brand-400/[0.07]")}>
                    {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand-400" />}
                    <span
                      className={cn(
                        "mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full transition-colors duration-300",
                        answered ? "bg-brand-400 text-[#0d1512]" : "ring-1 ring-white/20",
                      )}
                    >
                      {answered && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-[12.5px] font-semibold", active ? "text-white/80" : "text-white/45")}>{q.label}</span>
                      {answered && <span className="mt-0.5 block truncate text-[13.5px] font-semibold text-white/90">{q.answers.map((a) => a.text).join(" · ")}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-5 text-center text-[13px] leading-relaxed text-balance text-white/50">{sheet.note}</p>
        </div>
      </aside>
    </main>
  );
}
