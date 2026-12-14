"use client";

import { useState } from "react";
import { ACTIVITY_TYPES } from "@swaycall/shared";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/forms/form-bits";
import { AutosaveIndicator } from "@/components/forms/autosave-indicator";
import { useAutosave } from "@/components/forms/use-autosave";
import { Section, SoonBadge } from "@/components/app/page";
import { updateBusinessProfile } from "@/lib/actions/copilots";

export type BusinessValues = Record<
  | "company_name" | "website" | "activity_type" | "activity_other" | "offer_summary" | "description" | "ideal_customer"
  | "prospect_pains" | "selling_points" | "common_objections" | "objection_responses" | "competitors" | "sales_process"
  | "positioning" | "guarantees" | "goals" | "tone" | "instructions",
  string
>;

const GROUPS: { title: string; description: string; fields: { key: keyof BusinessValues; label: string; placeholder: string; rows?: number }[] }[] = [
  {
    title: "Ton activité en détail",
    description: "Plus ton copilote te connaît, plus ses suggestions seront justes.",
    fields: [
      { key: "description", label: "Description détaillée", placeholder: "Ton histoire, ton expertise, ta façon de travailler…", rows: 5 },
      { key: "positioning", label: "Positionnement", placeholder: "Comment tu te positionnes sur ton marché." },
      { key: "goals", label: "Tes objectifs commerciaux", placeholder: "Ex. 4 nouveaux clients par mois d'ici l'été." },
    ],
  },
  {
    title: "Tes prospects",
    description: "Pour qui tu travailles et ce qui les empêche d'avancer.",
    fields: [
      { key: "ideal_customer", label: "Client idéal", placeholder: "Secteur, taille, rôle de ton interlocuteur…" },
      { key: "prospect_pains", label: "Problématiques de tes prospects", placeholder: "Les difficultés qu'ils rencontrent." },
      { key: "competitors", label: "Concurrents et alternatives", placeholder: "Qui d'autre tes prospects envisagent." },
    ],
  },
  {
    title: "Ton argumentaire",
    description: "Tes arguments, tes garanties et ta manière de répondre aux objections.",
    fields: [
      { key: "selling_points", label: "Arguments commerciaux", placeholder: "Pourquoi travailler avec toi." },
      { key: "guarantees", label: "Garanties", placeholder: "Uniquement ce que tu peux réellement garantir." },
      { key: "common_objections", label: "Objections fréquentes", placeholder: "Ce que tu entends le plus souvent." },
      { key: "objection_responses", label: "Tes réponses habituelles", placeholder: "Comment tu y réponds aujourd'hui.", rows: 5 },
    ],
  },
  {
    title: "Ta façon de vendre",
    description: "Ton processus, ton ton et tes règles.",
    fields: [
      { key: "sales_process", label: "Processus commercial", placeholder: "Ex. Appel découverte, puis proposition, puis closing." },
      { key: "tone", label: "Ton de communication", placeholder: "Ex. Direct, chaleureux, sans jargon." },
      { key: "instructions", label: "Instructions spécifiques", placeholder: "Ce que ton copilote doit toujours (ou ne jamais) faire." },
    ],
  },
];

export function BusinessForm({ initial }: { initial: BusinessValues }) {
  const [values, setValues] = useState(initial);
  const { status, fieldErrors: errors } = useAutosave(values, (v) => updateBusinessProfile({ ...v, activity_type: v.activity_type || null } as never));
  const set = (k: keyof BusinessValues, v: string) => setValues((s) => ({ ...s, [k]: v }));

  return (
    <div className="grid gap-6">
      <div className="-mt-2 flex justify-end">
        <AutosaveIndicator status={status} />
      </div>
      <Section title="L'essentiel">
        <div className="grid gap-4">
          <div className="grid gap-4 @lg:grid-cols-2">
            <Field label="Entreprise ou activité" htmlFor="company_name" optional error={errors.company_name}>
              <Input id="company_name" value={values.company_name} onChange={(e) => set("company_name", e.target.value)} />
            </Field>
            <Field
              label="Site internet"
              htmlFor="website"
              optional
              error={errors.website}
              hint={
                <span className="inline-flex items-center gap-2">
                  Analyse automatique du site <SoonBadge />
                </span>
              }
            >
              <Input id="website" inputMode="url" placeholder="monsite.fr" value={values.website} onChange={(e) => set("website", e.target.value)} />
            </Field>
          </div>
          <div className="grid gap-4 @lg:grid-cols-2">
            <Field label="Domaine d'activité" htmlFor="activity_type" optional>
              <Select value={values.activity_type || "unset"} onValueChange={(v) => set("activity_type", v === "unset" ? "" : v)}>
                <SelectTrigger id="activity_type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unset">Non renseigné</SelectItem>
                  {ACTIVITY_TYPES.map((a) => (
                    <SelectItem key={a.value} value={a.value}>
                      {a.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            {values.activity_type === "other" && (
              <Field label="Précise ton activité" htmlFor="activity_other" error={errors.activity_other}>
                <Input id="activity_other" value={values.activity_other} onChange={(e) => set("activity_other", e.target.value)} />
              </Field>
            )}
          </div>
          <Field label="Ce que tu vends, en quelques mots" htmlFor="offer_summary" optional error={errors.offer_summary}>
            <Textarea id="offer_summary" rows={3} value={values.offer_summary} onChange={(e) => set("offer_summary", e.target.value)} />
          </Field>
        </div>
      </Section>
      {GROUPS.map((g) => (
        <Section key={g.title} title={g.title} description={g.description}>
          <div className="grid gap-4">
            {g.fields.map((f) => (
              <Field key={f.key} label={f.label} htmlFor={f.key} optional error={errors[f.key]}>
                <Textarea id={f.key} rows={f.rows ?? 3} placeholder={f.placeholder} value={values[f.key]} onChange={(e) => set(f.key, e.target.value)} />
              </Field>
            ))}
          </div>
        </Section>
      ))}
    </div>
  );
}
