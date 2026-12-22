"use client";

import { AlertTriangle, FileText, Gift, NotebookPen, Package, Plus, ShieldCheck, Swords, Trash2, Trophy, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/forms/form-bits";
import { QUESTION_INPUT, QUESTION_TEXTAREA, QuestionEditor, type Question, type QuestionHelpers } from "@/components/forms/question-editor";
import { createOffer, updateOffer } from "@/lib/actions/offers";
import { OfferCardMenu } from "./offer-card-menu";

export interface OfferValues {
  name: string;
  description: string;
  price_label: string;
  ideal_customer: string;
  problems: string;
  benefits: string;
  features: string;
  selling_points: string;
  differentiators: string;
  guarantees: string;
  objections: { objection: string; response: string }[];
  notes: string;
}

export const EMPTY_OFFER: OfferValues = {
  name: "",
  description: "",
  price_label: "",
  ideal_customer: "",
  problems: "",
  benefits: "",
  features: "",
  selling_points: "",
  differentiators: "",
  guarantees: "",
  objections: [],
  notes: "",
};

type TextKey = Exclude<keyof OfferValues, "objections">;

function buildQuestions({ values, set, errors }: QuestionHelpers<OfferValues>): Question<OfferValues>[] {
  const long = (key: TextKey, label: string, placeholder: string, rows = 5) => (
    <Field label={label} htmlFor={key} error={errors[key]}>
      <Textarea
        id={key}
        rows={rows}
        className={QUESTION_TEXTAREA}
        placeholder={placeholder}
        value={values[key]}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={!!errors[key]}
      />
    </Field>
  );
  const answers = (...list: { label?: string; text: string }[]) => list.map((a) => ({ ...a, text: a.text.trim() })).filter((a) => a.text);

  return [
    {
      key: "name",
      label: "Nom et prix",
      icon: Package,
      title: "Comment s'appelle ton offre ?",
      subtitle: "C'est la seule question obligatoire. Tu pourras compléter le reste quand tu veux.",
      required: true,
      fields: ["name", "price_label"],
      answers: answers({ text: values.name }, { text: values.price_label }),
      content: (
        <div className="grid gap-4">
          <Field label="Nom de l'offre" htmlFor="name" error={errors.name}>
            <Input
              id="name"
              className={QUESTION_INPUT}
              placeholder="Ex. Accompagnement acquisition 3 mois"
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
              aria-invalid={!!errors.name}
            />
          </Field>
          <Field label="Prix ou fourchette" htmlFor="price_label" optional error={errors.price_label}>
            <Input
              id="price_label"
              className={QUESTION_INPUT}
              placeholder="Ex. 4 500 € HT, ou 3 000 à 6 000 €"
              value={values.price_label}
              onChange={(e) => set("price_label", e.target.value)}
            />
          </Field>
        </div>
      ),
    },
    {
      key: "description",
      label: "Ce que tu proposes",
      icon: FileText,
      title: "En quoi consiste ton offre ?",
      subtitle: "Explique-la comme tu le ferais à un prospect, puis ce qui est inclus.",
      fields: ["description", "features"],
      answers: answers({ text: values.description }, { label: "Inclus", text: values.features }),
      content: (
        <div className="grid gap-4">
          {long("description", "Description", "Ex. J'aide les cabinets de conseil à trouver des clients sur LinkedIn.", 3)}
          {long("features", "Ce qui est inclus", "Durée, livrables, format…", 3)}
        </div>
      ),
    },
    {
      key: "customer",
      label: "Ton client idéal",
      icon: UsersRound,
      title: "À qui s'adresse-t-elle ?",
      subtitle: "Le client pour qui ton offre est faite.",
      fields: ["ideal_customer"],
      answers: answers({ text: values.ideal_customer }),
      content: long("ideal_customer", "Client idéal", "Ex. Dirigeants de PME B2B entre 10 et 50 salariés…"),
    },
    {
      key: "problems",
      label: "Ses problèmes",
      icon: AlertTriangle,
      title: "Quels problèmes règle-t-elle ?",
      subtitle: "Ce que ton client vit avant de travailler avec toi.",
      fields: ["problems"],
      answers: answers({ text: values.problems }),
      content: long("problems", "Problématiques traitées", "Ex. Pas de prospection structurée, dépendance au bouche-à-oreille…"),
    },
    {
      key: "benefits",
      label: "Ce qu'il y gagne",
      icon: Gift,
      title: "Qu'est-ce que ton client y gagne ?",
      subtitle: "Le résultat concret, une fois le travail terminé.",
      fields: ["benefits"],
      answers: answers({ text: values.benefits }),
      content: long("benefits", "Bénéfices", "Ex. Des rendez-vous qualifiés chaque semaine, sans y passer ses soirées."),
    },
    {
      key: "arguments",
      label: "Tes arguments",
      icon: Trophy,
      title: "Pourquoi te choisir, toi ?",
      subtitle: "Tes meilleurs arguments, et ce que les autres ne proposent pas.",
      fields: ["selling_points", "differentiators"],
      answers: answers({ text: values.selling_points }, { label: "Différence", text: values.differentiators }),
      content: (
        <div className="grid gap-4">
          {long("selling_points", "Arguments de vente", "Tes meilleurs arguments.", 3)}
          {long("differentiators", "Ce qui te distingue", "Ce qui te différencie de la concurrence.", 3)}
        </div>
      ),
    },
    {
      key: "guarantees",
      label: "Tes garanties",
      icon: ShieldCheck,
      title: "Qu'est-ce que tu garantis ?",
      subtitle: "Uniquement ce que tu peux réellement tenir : ton copilote pourra s'en servir.",
      fields: ["guarantees"],
      answers: answers({ text: values.guarantees }),
      content: long("guarantees", "Garanties", "Ex. Deux séries de retouches incluses."),
    },
    {
      key: "objections",
      label: "Les objections",
      icon: Swords,
      title: "Quelles objections entends-tu souvent ?",
      subtitle: "Et ce que tu réponds d'habitude, pour que ton copilote parle comme toi.",
      fields: ["objections"],
      answers: values.objections
        .filter((o) => o.objection.trim() || o.response.trim())
        .map((o) => ({ text: [o.objection.trim(), o.response.trim()].filter(Boolean).join("\n→ ") })),
      content: <Objections list={values.objections} onChange={(l) => set("objections", l)} error={errors.objections} />,
    },
    {
      key: "notes",
      label: "Autres infos",
      icon: NotebookPen,
      title: "Autre chose à savoir ?",
      subtitle: "Dernière question : conditions, délais, cas particuliers…",
      fields: ["notes"],
      answers: answers({ text: values.notes }),
      content: long("notes", "Notes", "Ex. Paiement en trois fois possible, démarrage sous deux semaines."),
    },
  ];
}

function Objections({ list, onChange, error }: { list: OfferValues["objections"]; onChange: (l: OfferValues["objections"]) => void; error?: string }) {
  // Une première paire est toujours affichée ; les paires vides ne sont pas enregistrées.
  const rows = list.length > 0 ? list : [{ objection: "", response: "" }];
  const edit = (i: number, patch: Partial<OfferValues["objections"][number]>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="grid gap-3">
      {rows.map((o, i) => (
        <div key={i} className="relative grid gap-3 rounded-2xl border bg-card p-4">
          <Field label={rows.length > 1 ? `Objection ${i + 1}` : "Objection"} htmlFor={`obj-${i}`}>
            <Input id={`obj-${i}`} className={QUESTION_INPUT} placeholder="« C'est trop cher. »" value={o.objection} onChange={(e) => edit(i, { objection: e.target.value })} />
          </Field>
          <Field label="Ta réponse habituelle" htmlFor={`resp-${i}`}>
            <Textarea id={`resp-${i}`} rows={2} className={QUESTION_TEXTAREA} value={o.response} onChange={(e) => edit(i, { response: e.target.value })} />
          </Field>
          {rows.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 size-8 text-muted-foreground"
              aria-label={`Retirer l'objection ${i + 1}`}
              onClick={() => onChange(rows.filter((_, j) => j !== i))}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      ))}
      {error && (
        <p role="alert" className="text-[13px] font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="button" variant="outline" className="justify-self-start rounded-full" onClick={() => onChange([...rows, { objection: "", response: "" }])}>
        <Plus /> Ajouter une objection
      </Button>
    </div>
  );
}

export function OfferForm({ id, initial }: { id?: string; initial: OfferValues }) {
  return (
    <QuestionEditor
      id={id}
      initial={initial}
      questions={buildQuestions}
      create={createOffer}
      update={updateOffer}
      listHref="/offres"
      listLabel="Mes offres"
      heading={(v) => v.name.trim() || "Ta nouvelle offre"}
      finishLabel="Terminer mon offre"
      sheet={{
        eyebrow: "La fiche de ton offre",
        pending: "Se remplit avec tes réponses",
        done: "Ton copilote a tout ce qu'il faut",
        note: "Tu peux passer une question et y revenir plus tard : chaque réponse est enregistrée quand tu continues.",
      }}
      actions={id ? <OfferCardMenu id={id} name={initial.name} redirectAfterDelete="/offres" /> : null}
    />
  );
}
