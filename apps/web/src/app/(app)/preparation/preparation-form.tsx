"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, Loader2, Puzzle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MEETING_TYPES } from "@swaycall/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/forms/form-bits";
import { AutosaveIndicator } from "@/components/forms/autosave-indicator";
import { useAutosave } from "@/components/forms/use-autosave";
import { Section } from "@/components/app/page";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { createPreparation, deletePreparation, updatePreparation } from "@/lib/actions/preparations";

export interface PreparationValues {
  title: string;
  prospect_name: string;
  prospect_company: string;
  prospect_website: string;
  meeting_type: string;
  context: string;
  known_info: string;
  objective: string;
  notes: string;
  offer_id: string;
  copilot_profile_id: string;
  objections_to_anticipate: string;
  /** Date et heure à Paris, au format d'un champ datetime-local (converties côté serveur). */
  scheduled_at: string;
  duration_minutes: string;
  meeting_url: string;
  calendar_event_id: string;
}

export const EMPTY_PREPARATION: PreparationValues = {
  title: "",
  prospect_name: "",
  prospect_company: "",
  prospect_website: "",
  meeting_type: "",
  context: "",
  known_info: "",
  objective: "",
  notes: "",
  offer_id: "",
  copilot_profile_id: "",
  objections_to_anticipate: "",
  scheduled_at: "",
  duration_minutes: "",
  meeting_url: "",
  calendar_event_id: "",
};

const DURATIONS = [15, 30, 45, 60, 90, 120];

export function PreparationForm({
  id,
  initial,
  offers,
  copilots,
}: {
  id?: string;
  initial: PreparationValues;
  offers: { id: string; name: string }[];
  copilots: { id: string; name: string; is_default: boolean }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});
  const [creating, startCreate] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const isEdit = Boolean(id);
  const { status, fieldErrors } = useAutosave(values, (v) => updatePreparation(id!, v), { enabled: isEdit });
  const errors = isEdit ? fieldErrors : createErrors;
  const set = (k: keyof PreparationValues, v: string) => setValues((s) => ({ ...s, [k]: v }));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link href="/preparation" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Mes préparations
        </Link>
        {isEdit && (
          <div className="flex items-center gap-2">
            <AutosaveIndicator status={status} />
            <Button variant="ghost" size="icon" aria-label="Supprimer la préparation" onClick={() => setConfirm(true)}>
              <Trash2 />
            </Button>
          </div>
        )}
      </div>

      {isEdit && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-4">
          <Puzzle className="mt-0.5 size-5 shrink-0 text-brand-600" />
          <div className="text-[13.5px] leading-relaxed text-brand-900">
            <p className="font-bold">Prête pour ton rendez-vous</p>
            <p>Ouvre ton appel Google Meet puis l&apos;extension SwayCall : sélectionne cette préparation avant de démarrer ton copilote.</p>
          </div>
        </div>
      )}

      <form
        className="grid gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (isEdit) return;
          startCreate(async () => {
            const r = await createPreparation(values);
            if (!r.ok) {
              setCreateErrors(r.fieldErrors ?? {});
              toast.error(r.error);
              return;
            }
            toast.success("Préparation enregistrée.");
            router.replace(`/preparation/${r.data!.id}`);
          });
        }}
      >
        <Section title="Le rendez-vous" description="Planifie-le pour le retrouver sur ton accueil au bon moment.">
          <div className="grid gap-4">
            <div className="grid gap-4 @lg:grid-cols-[1.3fr_1fr]">
              <Field label="Date et heure" htmlFor="scheduled_at" optional error={errors.scheduled_at} hint="Heure de Paris.">
                <Input id="scheduled_at" type="datetime-local" value={values.scheduled_at} onChange={(e) => set("scheduled_at", e.target.value)} />
              </Field>
              <Field label="Durée prévue" htmlFor="duration_minutes" optional error={errors.duration_minutes}>
                <Select value={values.duration_minutes || "unset"} onValueChange={(v) => set("duration_minutes", v === "unset" ? "" : v)}>
                  <SelectTrigger id="duration_minutes" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unset">Non précisée</SelectItem>
                    {(DURATIONS.includes(Number(values.duration_minutes)) || !values.duration_minutes ? DURATIONS : [...DURATIONS, Number(values.duration_minutes)]).map((d) => (
                      <SelectItem key={d} value={String(d)}>
                        {d < 60 ? `${d} min` : d % 60 ? `${Math.floor(d / 60)} h ${d % 60}` : `${d / 60} h`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 @lg:grid-cols-[1.3fr_1fr]">
              <Field label="Lien de la visio" htmlFor="meeting_url" optional error={errors.meeting_url} hint="Ex. meet.google.com/abc-defg-hij">
                <Input id="meeting_url" inputMode="url" value={values.meeting_url} onChange={(e) => set("meeting_url", e.target.value)} />
              </Field>
              <Field label="Type" htmlFor="meeting_type" optional>
                <Select value={values.meeting_type || "unset"} onValueChange={(v) => set("meeting_type", v === "unset" ? "" : v)}>
                  <SelectTrigger id="meeting_type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unset">Non précisé</SelectItem>
                    {MEETING_TYPES.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </div>
        </Section>

        <Section title="Le prospect">
          <div className="grid gap-4 @lg:grid-cols-2">
            <Field label="Nom du prospect" htmlFor="prospect_name" optional error={errors.prospect_name}>
              <Input id="prospect_name" autoFocus={!isEdit} value={values.prospect_name} onChange={(e) => set("prospect_name", e.target.value)} />
            </Field>
            <Field label="Entreprise" htmlFor="prospect_company" optional error={errors.prospect_company}>
              <Input id="prospect_company" value={values.prospect_company} onChange={(e) => set("prospect_company", e.target.value)} />
            </Field>
            <Field label="Site internet" htmlFor="prospect_website" optional error={errors.prospect_website}>
              <Input id="prospect_website" inputMode="url" placeholder="entreprise.fr" value={values.prospect_website} onChange={(e) => set("prospect_website", e.target.value)} />
            </Field>
            <Field label="Titre du rendez-vous" htmlFor="title" optional error={errors.title} hint="Sinon, on utilisera le nom du prospect.">
              <Input id="title" value={values.title} onChange={(e) => set("title", e.target.value)} />
            </Field>
          </div>
        </Section>

        <Section title="Ta préparation" description="Le copilote s'appuie sur ces informations pendant l'appel.">
          <div className="grid gap-4">
            <Field label="Objectif du rendez-vous" htmlFor="objective" optional error={errors.objective}>
              <Input id="objective" placeholder="Ex. Obtenir un accord de principe sur l'accompagnement" value={values.objective} onChange={(e) => set("objective", e.target.value)} />
            </Field>
            <Field label="Contexte commercial" htmlFor="context" optional error={errors.context}>
              <Textarea id="context" rows={3} placeholder="Comment ce rendez-vous a été obtenu, où en est le prospect…" value={values.context} onChange={(e) => set("context", e.target.value)} />
            </Field>
            <Field label="Besoins connus du prospect" htmlFor="known_info" optional error={errors.known_info}>
              <Textarea id="known_info" rows={3} placeholder="Besoins, budget, échéances, décideurs…" value={values.known_info} onChange={(e) => set("known_info", e.target.value)} />
            </Field>
            <div className="grid gap-4 @lg:grid-cols-2">
              <Field label="Offre à proposer" htmlFor="offer_id" optional>
                <Select value={values.offer_id || "none"} onValueChange={(v) => set("offer_id", v === "none" ? "" : v)}>
                  <SelectTrigger id="offer_id" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucune</SelectItem>
                    {offers.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Profil de copilote" htmlFor="copilot_profile_id" optional>
                <Select value={values.copilot_profile_id || "default"} onValueChange={(v) => set("copilot_profile_id", v === "default" ? "" : v)}>
                  <SelectTrigger id="copilot_profile_id" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Profil par défaut</SelectItem>
                    {copilots.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="Objections à anticiper" htmlFor="objections_to_anticipate" optional error={errors.objections_to_anticipate}>
              <Textarea
                id="objections_to_anticipate"
                rows={3}
                placeholder="Ex. « C'est trop cher », « Je dois en parler à mon associé »…"
                value={values.objections_to_anticipate}
                onChange={(e) => set("objections_to_anticipate", e.target.value)}
              />
            </Field>
            <Field label="Points importants à aborder" htmlFor="notes" optional error={errors.notes}>
              <Textarea id="notes" rows={3} value={values.notes} onChange={(e) => set("notes", e.target.value)} />
            </Field>
          </div>
        </Section>

        {!isEdit && (
          <div className="sticky bottom-4 flex justify-end">
            <Button type="submit" size="lg" className="h-11 font-semibold shadow-md" disabled={creating}>
              {creating && <Loader2 className="animate-spin" />}
              Enregistrer la préparation
            </Button>
          </div>
        )}
      </form>

      {isEdit && (
        <ConfirmDialog
          open={confirm}
          onOpenChange={setConfirm}
          title="Supprimer cette préparation ?"
          description="Les appels déjà réalisés avec cette préparation restent dans ton historique."
          onConfirm={async () => {
            const r = await deletePreparation(id!);
            if (!r.ok) {
              toast.error(r.error);
              return true;
            }
            toast.success(r.message);
            router.push("/preparation");
          }}
        />
      )}
    </div>
  );
}
