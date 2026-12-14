"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Plus, X } from "lucide-react";
import { COPILOT_BEHAVIORS, INSTRUCTION_EXAMPLES, MEETING_TYPES, TONES } from "@swaycall/shared";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/forms/form-bits";
import { CheckList } from "@/components/forms/check-list";
import { AutosaveIndicator } from "@/components/forms/autosave-indicator";
import { useAutosave } from "@/components/forms/use-autosave";
import { Section } from "@/components/app/page";
import { updateCopilot } from "@/lib/actions/copilots";
import { CopilotCardMenu } from "./copilot-card-menu";

export interface CopilotValues {
  name: string;
  description: string;
  meeting_type: string;
  main_goal: string;
  tone: string;
  methodology: string;
  behavior: Record<string, boolean | string>;
  instructions: string[];
  offer_ids: string[];
  knowledge_ids: string[];
}

const METHODOLOGIES = [
  { value: "none", label: "Aucune méthodologie imposée" },
  { value: "spin", label: "SPIN Selling" },
  { value: "bant", label: "BANT" },
  { value: "meddic", label: "MEDDIC" },
  { value: "challenger", label: "Challenger Sale" },
  { value: "custom", label: "Ma propre méthode" },
];

export function CopilotForm({
  id,
  isDefault,
  initial,
  offers,
  knowledge,
}: {
  id: string;
  isDefault: boolean;
  initial: CopilotValues;
  offers: { id: string; label: string; hint?: string | null }[];
  knowledge: { id: string; label: string; hint?: string | null }[];
}) {
  const [values, setValues] = useState(initial);
  const [draft, setDraft] = useState("");
  const { status, fieldErrors: errors } = useAutosave(values, (v) =>
    updateCopilot(id, { ...v, methodology: v.methodology === "none" ? "" : v.methodology }),
  );
  const set = <K extends keyof CopilotValues>(k: K, v: CopilotValues[K]) => setValues((s) => ({ ...s, [k]: v }));

  const addInstruction = (text: string) => {
    const t = text.trim();
    if (!t || values.instructions.includes(t) || values.instructions.length >= 30) return;
    set("instructions", [...values.instructions, t]);
    setDraft("");
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link href="/copilote" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Mes profils
        </Link>
        <div className="flex items-center gap-2">
          <AutosaveIndicator status={status} />
          <CopilotCardMenu id={id} name={values.name || "ce profil"} isDefault={isDefault} redirectAfterDelete="/copilote" />
        </div>
      </div>

      <div className="grid gap-6">
        <Section title="Identité du profil">
          <div className="grid gap-4">
            <Field label="Nom" htmlFor="name" error={errors.name}>
              <Input id="name" className="h-11 text-[15px] font-semibold" value={values.name} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label="Description" htmlFor="description" optional error={errors.description}>
              <Textarea id="description" rows={2} value={values.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <div className="grid gap-4 @lg:grid-cols-2">
              <Field label="Type de rendez-vous" htmlFor="meeting_type">
                <Select value={values.meeting_type || "other"} onValueChange={(v) => set("meeting_type", v)}>
                  <SelectTrigger id="meeting_type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MEETING_TYPES.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Ton de communication" htmlFor="tone">
                <Select value={values.tone || "direct"} onValueChange={(v) => set("tone", v)}>
                  <SelectTrigger id="tone" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TONES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="Objectif principal" htmlFor="main_goal" optional error={errors.main_goal}>
              <Input id="main_goal" placeholder="Ex. Obtenir un engagement clair en fin d'appel" value={values.main_goal} onChange={(e) => set("main_goal", e.target.value)} />
            </Field>
          </div>
        </Section>

        <Section title="Comportement" description="Comment ton copilote doit t'aider pendant l'appel.">
          <ul className="grid gap-x-8 gap-y-3.5 @lg:grid-cols-2">
            {COPILOT_BEHAVIORS.map((b) => (
              <li key={b.key} className="flex items-center justify-between gap-4">
                <Label htmlFor={`b-${b.key}`} className="text-[13.5px] font-semibold">
                  {b.label}
                </Label>
                <Switch
                  id={`b-${b.key}`}
                  checked={values.behavior[b.key] === true}
                  onCheckedChange={(v) => set("behavior", { ...values.behavior, [b.key]: v })}
                />
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Instructions personnalisées" description="Des règles que ton copilote doit toujours respecter.">
          {values.instructions.length > 0 && (
            <ul className="mb-4 grid gap-2">
              {values.instructions.map((ins, i) => (
                <li key={i} className="flex items-start gap-3 rounded-xl border bg-secondary/30 px-3.5 py-2.5 text-[13.5px] font-medium">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-700">{i + 1}</span>
                  <span className="flex-1">{ins}</span>
                  <button
                    type="button"
                    aria-label="Retirer cette instruction"
                    onClick={() => set("instructions", values.instructions.filter((_, j) => j !== i))}
                    className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addInstruction(draft);
            }}
          >
            <Input placeholder="Ex. Ne fais aucune promesse que je ne peux pas tenir." value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Nouvelle instruction" maxLength={500} />
            <Button type="submit" variant="outline" disabled={!draft.trim()}>
              <Plus /> Ajouter
            </Button>
          </form>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {INSTRUCTION_EXAMPLES.filter((ex) => !values.instructions.includes(ex)).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => addInstruction(ex)}
                className="rounded-full border border-dashed px-2.5 py-1 text-[12px] font-semibold text-muted-foreground transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                + {ex}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Offres associées" description="Les offres dont ce copilote doit connaître les détails.">
          <CheckList
            label="Offres associées"
            items={offers}
            selected={values.offer_ids}
            onChange={(ids) => set("offer_ids", ids)}
            empty={
              <>
                Aucune offre pour l&apos;instant.{" "}
                <Link href="/offres/nouvelle" className="font-semibold text-primary hover:underline">
                  Ajouter une offre
                </Link>
              </>
            }
          />
        </Section>

        <Section title="Connaissances pertinentes" description="Les sources de ta base de connaissances à privilégier pour ce profil.">
          <CheckList
            label="Connaissances associées"
            items={knowledge}
            selected={values.knowledge_ids}
            onChange={(ids) => set("knowledge_ids", ids)}
            empty={
              <>
                Ta base de connaissances est vide.{" "}
                <Link href="/connaissances" className="font-semibold text-primary hover:underline">
                  Ajouter une source
                </Link>
              </>
            }
          />
        </Section>

        <Section title="Méthodologie commerciale" description="Facultatif. SwayCall n'impose aucune méthode : choisis celle que tu utilises, si tu en suis une.">
          <Select value={values.methodology || "none"} onValueChange={(v) => set("methodology", v)}>
            <SelectTrigger className="w-full sm:w-80" aria-label="Méthodologie">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {METHODOLOGIES.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="mt-2 text-[12.5px] text-muted-foreground">Enregistré dès maintenant, exploité par les prochaines versions du moteur de suggestions.</p>
        </Section>
      </div>
    </div>
  );
}
