"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/forms/form-bits";
import { AutosaveIndicator } from "@/components/forms/autosave-indicator";
import { useAutosave } from "@/components/forms/use-autosave";
import { Section } from "@/components/app/page";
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

const TEXT_FIELDS: { section: string; description: string; fields: { key: keyof OfferValues; label: string; placeholder: string }[] }[] = [
  {
    section: "Pour qui ?",
    description: "Le client idéal et les problèmes que ton offre résout.",
    fields: [
      { key: "ideal_customer", label: "Client idéal", placeholder: "Ex. Dirigeants de PME B2B entre 10 et 50 salariés…" },
      { key: "problems", label: "Problématiques traitées", placeholder: "Ex. Pas de prospection structurée, dépendance au bouche-à-oreille…" },
    ],
  },
  {
    section: "Ta valeur",
    description: "Ce qui rend ton offre convaincante.",
    fields: [
      { key: "benefits", label: "Bénéfices", placeholder: "Ce que ton client obtient concrètement." },
      { key: "features", label: "Caractéristiques", placeholder: "Ce qui est inclus : durée, livrables, format…" },
      { key: "selling_points", label: "Arguments de vente", placeholder: "Tes meilleurs arguments." },
      { key: "differentiators", label: "Différenciateurs", placeholder: "Ce qui te distingue de la concurrence." },
      { key: "guarantees", label: "Garanties", placeholder: "Uniquement ce que tu peux réellement garantir." },
    ],
  },
];

export function OfferForm({ id, initial }: { id?: string; initial: OfferValues }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});
  const [creating, startCreate] = useTransition();
  const isEdit = Boolean(id);
  const { status, fieldErrors } = useAutosave(values, (v) => updateOffer(id!, v), { enabled: isEdit });
  const errors = isEdit ? fieldErrors : createErrors;

  const set = <K extends keyof OfferValues>(key: K, value: OfferValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  const create = () =>
    startCreate(async () => {
      const r = await createOffer(values);
      if (!r.ok) {
        setCreateErrors(r.fieldErrors ?? {});
        toast.error(r.error);
        return;
      }
      toast.success("Offre créée. Les prochaines modifications sont enregistrées automatiquement.");
      router.replace(`/offres/${r.data!.id}`);
    });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link href="/offres" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Mes offres
        </Link>
        {isEdit ? (
          <div className="flex items-center gap-2">
            <AutosaveIndicator status={status} />
            <OfferCardMenu id={id!} name={values.name || "cette offre"} redirectAfterDelete="/offres" />
          </div>
        ) : null}
      </div>

      <form
        className="grid gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isEdit) create();
        }}
      >
        <Section title="L'essentiel">
          <div className="grid gap-4">
            <Field label="Nom de l'offre" htmlFor="name" error={errors.name}>
              <Input id="name" className="h-11 text-[15px] font-semibold" placeholder="Ex. Accompagnement acquisition 3 mois" value={values.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} autoFocus={!isEdit} />
            </Field>
            <div className="grid gap-4 @2xl:grid-cols-[1fr_240px]">
              <Field label="Description" htmlFor="description" optional error={errors.description}>
                <Textarea id="description" rows={3} placeholder="En quoi consiste ton offre ?" value={values.description} onChange={(e) => set("description", e.target.value)} />
              </Field>
              <Field label="Prix ou fourchette" htmlFor="price_label" optional error={errors.price_label} hint="Ex. 4 500 € HT, ou 3 000 à 6 000 €">
                <Input id="price_label" value={values.price_label} onChange={(e) => set("price_label", e.target.value)} />
              </Field>
            </div>
          </div>
        </Section>

        {TEXT_FIELDS.map((group) => (
          <Section key={group.section} title={group.section} description={group.description}>
            <div className="grid gap-4 @2xl:grid-cols-2">
              {group.fields.map((f) => (
                <Field key={f.key} label={f.label} htmlFor={f.key} optional error={errors[f.key]}>
                  <Textarea id={f.key} rows={3} placeholder={f.placeholder} value={values[f.key] as string} onChange={(e) => set(f.key, e.target.value)} />
                </Field>
              ))}
            </div>
          </Section>
        ))}

        <Section
          title="Objections fréquentes"
          description="Les objections que tu entends souvent sur cette offre, et la façon dont tu y réponds."
          actions={
            <Button type="button" variant="outline" size="sm" onClick={() => set("objections", [...values.objections, { objection: "", response: "" }])}>
              <Plus /> Ajouter
            </Button>
          }
        >
          {values.objections.length === 0 ? (
            <button
              type="button"
              onClick={() => set("objections", [{ objection: "", response: "" }])}
              className="w-full rounded-xl border border-dashed px-4 py-6 text-[13.5px] font-semibold text-muted-foreground transition-colors hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700"
            >
              Ajouter une première objection
            </button>
          ) : (
            <ul className="grid gap-3">
              {values.objections.map((o, i) => (
                <li key={i} className="grid gap-3 rounded-xl border bg-secondary/30 p-4 @2xl:grid-cols-[1fr_1.4fr_auto]">
                  <Field label={`Objection ${i + 1}`} htmlFor={`obj-${i}`}>
                    <Textarea
                      id={`obj-${i}`}
                      rows={2}
                      className="bg-card"
                      placeholder="« C'est trop cher. »"
                      value={o.objection}
                      onChange={(e) => set("objections", values.objections.map((x, j) => (j === i ? { ...x, objection: e.target.value } : x)))}
                    />
                  </Field>
                  <Field label="Ta réponse habituelle" htmlFor={`resp-${i}`}>
                    <Textarea
                      id={`resp-${i}`}
                      rows={2}
                      className="bg-card"
                      value={o.response}
                      onChange={(e) => set("objections", values.objections.map((x, j) => (j === i ? { ...x, response: e.target.value } : x)))}
                    />
                  </Field>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="self-start md:mt-7"
                    aria-label={`Retirer l'objection ${i + 1}`}
                    onClick={() => set("objections", values.objections.filter((_, j) => j !== i))}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Informations complémentaires">
          <Field label="Notes" htmlFor="notes" optional error={errors.notes}>
            <Textarea id="notes" rows={4} placeholder="Conditions, délais, cas particuliers…" value={values.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
        </Section>

        {!isEdit && (
          <div className="sticky bottom-4 flex justify-end">
            <Button type="submit" size="lg" className="h-11 font-semibold shadow-md" disabled={creating}>
              {creating && <Loader2 className="animate-spin" />}
              Créer l&apos;offre
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
