"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarClock,
  Compass,
  Handshake,
  ListChecks,
  MessageSquareQuote,
  MoreHorizontal,
  Package,
  Presentation,
  Puzzle,
  RefreshCw,
  Scale,
  Search,
  Shapes,
  ShieldCheck,
  Target,
  Trash2,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { MEETING_TYPES } from "@swaycall/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { ChoiceGrid } from "@/components/forms/choice-grid";
import { Field } from "@/components/forms/form-bits";
import { QUESTION_INPUT, QUESTION_TEXTAREA, QuestionEditor, type Question, type QuestionHelpers } from "@/components/forms/question-editor";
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
const durationLabel = (d: number) => (d < 60 ? `${d} min` : d % 60 ? `${Math.floor(d / 60)} h ${d % 60}` : `${d / 60} h`);

const TYPE_ICONS: Record<string, LucideIcon> = {
  discovery: Compass,
  demo: Presentation,
  closing: Handshake,
  negotiation: Scale,
  follow_up: RefreshCw,
  other: MoreHorizontal,
};

// L'heure saisie est déjà celle de Paris : on la relit telle quelle, sans conversion de fuseau.
const whenFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const whenLabel = (local: string) => {
  const d = new Date(`${local.slice(0, 16)}Z`);
  return Number.isNaN(d.getTime()) ? "" : whenFmt.format(d);
};

/** Réponses non vides, dans l'ordre d'affichage. */
const answers = (...list: (string | { label: string; text: string })[]) =>
  list.map((a) => (typeof a === "string" ? { text: a.trim() } : { ...a, text: a.text.trim() })).filter((a) => a.text);

type Offer = { id: string; name: string };
type Copilot = { id: string; name: string; is_default: boolean };

function buildQuestions({ values, set, errors }: QuestionHelpers<PreparationValues>, offers: Offer[], copilots: Copilot[]): Question<PreparationValues>[] {
  const durations = values.duration_minutes && !DURATIONS.includes(Number(values.duration_minutes)) ? [...DURATIONS, Number(values.duration_minutes)] : DURATIONS;
  const long = (key: "objective" | "context" | "known_info" | "objections_to_anticipate" | "notes", label: string, placeholder: string) => (
    <Field label={label} htmlFor={key} error={errors[key]}>
      <Textarea
        id={key}
        rows={5}
        className={QUESTION_TEXTAREA}
        placeholder={placeholder}
        value={values[key]}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={!!errors[key]}
      />
    </Field>
  );

  return [
    {
      key: "prospect",
      label: "Ton prospect",
      icon: UserRound,
      title: "Avec qui as-tu rendez-vous ?",
      subtitle: "Son nom suffit pour commencer.",
      fields: ["prospect_name", "prospect_company", "prospect_website"],
      answers: answers(values.prospect_name, values.prospect_company, values.prospect_website),
      content: (
        <div className="grid gap-4">
          <div className="grid gap-4 @2xl:grid-cols-2">
            <Field label="Nom du prospect" htmlFor="prospect_name" error={errors.prospect_name}>
              <Input id="prospect_name" className={QUESTION_INPUT} value={values.prospect_name} onChange={(e) => set("prospect_name", e.target.value)} />
            </Field>
            <Field label="Entreprise" htmlFor="prospect_company" error={errors.prospect_company}>
              <Input id="prospect_company" className={QUESTION_INPUT} value={values.prospect_company} onChange={(e) => set("prospect_company", e.target.value)} />
            </Field>
          </div>
          <Field label="Site internet" htmlFor="prospect_website" error={errors.prospect_website}>
            <Input
              id="prospect_website"
              inputMode="url"
              placeholder="entreprise.fr"
              className={QUESTION_INPUT}
              value={values.prospect_website}
              onChange={(e) => set("prospect_website", e.target.value)}
              aria-invalid={!!errors.prospect_website}
            />
          </Field>
        </div>
      ),
    },
    {
      key: "when",
      label: "Date et lien",
      icon: CalendarClock,
      title: "C'est prévu pour quand ?",
      subtitle: "Avec une date, tu retrouveras ce rendez-vous sur ton accueil au bon moment.",
      fields: ["scheduled_at", "duration_minutes", "meeting_url"],
      answers: answers(whenLabel(values.scheduled_at), values.duration_minutes ? durationLabel(Number(values.duration_minutes)) : "", values.meeting_url),
      content: (
        <div className="grid gap-5">
          <Field label="Date et heure" htmlFor="scheduled_at" error={errors.scheduled_at} hint="Heure de Paris.">
            <Input
              id="scheduled_at"
              type="datetime-local"
              className={QUESTION_INPUT}
              value={values.scheduled_at}
              onChange={(e) => set("scheduled_at", e.target.value)}
              aria-invalid={!!errors.scheduled_at}
            />
          </Field>
          <div className="grid gap-2">
            <p id="duree-label" className="text-[13px] font-semibold text-foreground/90">
              Durée prévue
            </p>
            <div role="group" aria-labelledby="duree-label" className="flex flex-wrap gap-2">
              {durations.map((d) => {
                const on = values.duration_minutes === String(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set("duration_minutes", on ? "" : String(d))}
                    className={
                      "h-10 rounded-full border px-4 text-[14px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 " +
                      (on ? "border-brand-900 bg-brand-900 text-white" : "bg-card hover:border-brand-300")
                    }
                  >
                    {durationLabel(d)}
                  </button>
                );
              })}
            </div>
            {errors.duration_minutes && (
              <p role="alert" className="text-[13px] font-medium text-destructive">
                {errors.duration_minutes}
              </p>
            )}
          </div>
          <Field label="Lien de la visio" htmlFor="meeting_url" error={errors.meeting_url}>
            <Input
              id="meeting_url"
              inputMode="url"
              placeholder="meet.google.com/abc-defg-hij"
              className={QUESTION_INPUT}
              value={values.meeting_url}
              onChange={(e) => set("meeting_url", e.target.value)}
              aria-invalid={!!errors.meeting_url}
            />
          </Field>
        </div>
      ),
    },
    {
      key: "type",
      label: "Type de rendez-vous",
      icon: Shapes,
      title: "Quel type de rendez-vous est-ce ?",
      subtitle: "Ton copilote n'aide pas de la même façon en découverte et en closing.",
      fields: ["meeting_type", "title"],
      answers: answers(MEETING_TYPES.find((m) => m.value === values.meeting_type)?.label ?? "", { label: "Titre", text: values.title }),
      content: (
        <div className="grid gap-5">
          <ChoiceGrid
            name="Type de rendez-vous"
            variant="tile"
            clearable
            options={MEETING_TYPES.map((m) => ({ value: m.value, label: m.label, icon: TYPE_ICONS[m.value] ?? Shapes }))}
            value={values.meeting_type || null}
            onChange={(v) => set("meeting_type", v)}
          />
          <Field label="Titre du rendez-vous" htmlFor="title" error={errors.title} hint="Sinon, on utilisera le nom du prospect.">
            <Input id="title" className={QUESTION_INPUT} value={values.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
        </div>
      ),
    },
    {
      key: "objective",
      label: "Ton objectif",
      icon: Target,
      title: "Qu'est-ce que tu veux obtenir ?",
      subtitle: "Le résultat qui te ferait dire que ce rendez-vous est réussi.",
      fields: ["objective"],
      answers: answers(values.objective),
      content: long("objective", "Objectif du rendez-vous", "Ex. Obtenir un accord de principe sur l'accompagnement."),
    },
    {
      key: "context",
      label: "Le contexte",
      icon: MessageSquareQuote,
      title: "Où en es-tu avec ce prospect ?",
      subtitle: "Comment vous vous êtes trouvés, et ce que vous vous êtes déjà dit.",
      fields: ["context"],
      answers: answers(values.context),
      content: long("context", "Contexte commercial", "Ex. Il m'a contacté sur LinkedIn après un article, premier échange la semaine dernière."),
    },
    {
      key: "needs",
      label: "Ses besoins",
      icon: Search,
      title: "Que sais-tu de ses besoins ?",
      subtitle: "Budget, échéances, décideurs : même une seule information aide.",
      fields: ["known_info"],
      answers: answers(values.known_info),
      content: long("known_info", "Besoins connus du prospect", "Ex. Veut lancer son nouveau site avant mars, décide avec son associé."),
    },
    {
      key: "offer",
      label: "Ton offre",
      icon: Package,
      title: "Quelle offre vas-tu lui proposer ?",
      subtitle: "Ton copilote s'appuiera sur ses arguments et ses réponses aux objections.",
      fields: ["offer_id", "copilot_profile_id"],
      answers: answers(offers.find((o) => o.id === values.offer_id)?.name ?? "", {
        label: "Copilote",
        text: copilots.find((c) => c.id === values.copilot_profile_id)?.name ?? "",
      }),
      content: (
        <div className="grid gap-5">
          {offers.length > 0 ? (
            <ChoiceGrid
              name="Offre à proposer"
              variant="row"
              clearable
              options={offers.map((o) => ({ value: o.id, label: o.name, icon: Package }))}
              value={values.offer_id || null}
              onChange={(v) => set("offer_id", v)}
            />
          ) : (
            <p className="rounded-2xl border border-dashed px-5 py-6 text-[14px] leading-relaxed text-muted-foreground">
              Tu n&apos;as pas encore d&apos;offre. Tu pourras en ajouter une dans{" "}
              <Link href="/offres" className="font-semibold text-primary hover:underline">
                Mes offres
              </Link>{" "}
              puis la choisir ici.
            </p>
          )}
          {/* Un seul profil : il n'y a rien à choisir. */}
          {(copilots.length > 1 || values.copilot_profile_id) && (
            <Field label="Profil de copilote" htmlFor="copilot_profile_id">
              <Select value={values.copilot_profile_id || "default"} onValueChange={(v) => set("copilot_profile_id", v === "default" ? "" : v)}>
                <SelectTrigger id="copilot_profile_id" className="w-full rounded-xl px-4 text-[15px] data-[size=default]:h-12">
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
          )}
        </div>
      ),
    },
    {
      key: "objections",
      label: "Ses objections",
      icon: ShieldCheck,
      title: "Qu'est-ce qui pourrait le faire hésiter ?",
      subtitle: "Note les objections que tu sens venir, ton copilote les gardera en tête.",
      fields: ["objections_to_anticipate"],
      answers: answers(values.objections_to_anticipate),
      content: long("objections_to_anticipate", "Objections à anticiper", "Ex. « C'est trop cher », « Je dois en parler à mon associé »…"),
    },
    {
      key: "notes",
      label: "À ne pas oublier",
      icon: ListChecks,
      title: "Que veux-tu absolument aborder ?",
      subtitle: "Dernière question : les points à ne pas oublier pendant l'appel.",
      fields: ["notes"],
      answers: answers(values.notes),
      content: long("notes", "Points importants à aborder", "Ex. Parler du délai de livraison, demander qui valide le devis."),
    },
  ];
}

export function PreparationForm({
  id,
  initial,
  offers,
  copilots,
  children,
}: {
  id?: string;
  initial: PreparationValues;
  offers: Offer[];
  copilots: Copilot[];
  children?: React.ReactNode;
}) {
  return (
    <QuestionEditor
      id={id}
      initial={initial}
      questions={(h) => buildQuestions(h, offers, copilots)}
      create={createPreparation}
      update={updatePreparation}
      listHref="/preparation"
      listLabel="Mes préparations"
      heading={(v) => v.title.trim() || [v.prospect_name.trim(), v.prospect_company.trim()].filter(Boolean).join(" · ") || "Ton rendez-vous"}
      finishLabel="Terminer ma préparation"
      sheet={{
        eyebrow: "Ta fiche de rendez-vous",
        pending: "Se remplit avec tes réponses",
        done: "Prête pour ton rendez-vous",
        note: "Tu peux passer une question et y revenir plus tard : chaque réponse est enregistrée quand tu continues.",
      }}
      actions={id ? <DeletePreparation id={id} /> : null}
    >
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-4">
        <Puzzle className="mt-0.5 size-5 shrink-0 text-brand-600" />
        <p className="text-[14px] leading-relaxed text-brand-900">
          <span className="font-bold">Le jour J :</span> ouvre ton appel Google Meet puis l&apos;extension SwayCall, et sélectionne cette préparation avant de démarrer ton copilote.
        </p>
      </div>
      {children}
    </QuestionEditor>
  );
}

function DeletePreparation({ id }: { id: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Button variant="ghost" size="icon" aria-label="Supprimer la préparation" onClick={() => setConfirm(true)}>
        <Trash2 />
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Supprimer cette préparation ?"
        description="Les appels déjà réalisés avec cette préparation restent dans ton historique."
        onConfirm={async () => {
          const r = await deletePreparation(id);
          if (!r.ok) {
            toast.error(r.error);
            return true;
          }
          toast.success(r.message);
          router.push("/preparation");
        }}
      />
    </>
  );
}
