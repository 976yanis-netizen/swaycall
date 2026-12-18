import { notFound } from "next/navigation";
import { formatQuestions, MISSION_ICONS } from "@swaycall/shared/rewards";
import { isoToZonedLocal } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { saveMission } from "@/lib/actions/rewards-admin";
import { AdminForm } from "@/components/rewards/admin/ui";
import { Choice, F, STATUS_OPTIONS, TextArea, TextInput } from "@/components/rewards/admin/fields";

const local = (iso: string | null) => (iso ? isoToZonedLocal(iso, "Europe/Paris") : "");

export default async function MissionEditPage(props: PageProps<"/rewards/admin/missions/[id]">) {
  const { id } = await props.params;
  const db = createAdminClient();
  const creating = id === "nouvelle";
  if (!creating && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ data: mission }, { data: events }] = await Promise.all([
    creating ? Promise.resolve({ data: null }) : db.from("rewards_missions").select("*").eq("id", id).maybeSingle(),
    db.from("rewards_events").select("id, title").neq("status", "archived").order("starts_at", { ascending: false }),
  ]);
  if (!creating && !mission) notFound();
  const m = mission;
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>{creating ? "Nouvelle mission" : m!.title}</h2>
          <p>Les missions « Validée à l&apos;envoi » créditent dès la réponse. Les missions vérifiées arrivent dans l&apos;onglet Validations.</p>
        </div>
      </div>
      <div className="rw-card mt-6">
        <AdminForm action={saveMission} className="grid gap-4 sm:grid-cols-2">
          {m && <input type="hidden" name="id" value={m.id} />}
          <F label="Titre">
            <TextInput name="title" required maxLength={80} defaultValue={m?.title} />
          </F>
          <F label="Identifiant" hint="Minuscules, chiffres et tirets. Sert d'ancre dans l'espace membre.">
            <TextInput name="slug" required pattern="[a-z0-9-]{2,60}" defaultValue={m?.slug} />
          </F>
          <F label="Description" wide>
            <TextArea name="description" maxLength={600} defaultValue={m?.description} />
          </F>
          <F label="Points">
            <TextInput name="points" type="number" required min={1} max={100000} defaultValue={m?.points ?? 30} />
          </F>
          <F label="Icône">
            <Choice name="icon" defaultValue={m?.icon ?? "sparkles"} options={MISSION_ICONS.map((i) => [i, i])} />
          </F>
          <F label="Rythme">
            <Choice
              name="cadence"
              defaultValue={m?.cadence ?? "once"}
              options={[
                ["once", "Une fois"],
                ["weekly", "Une fois par semaine"],
                ["repeatable", "Répétable"],
              ]}
            />
          </F>
          <F label="Limite par membre" hint="Vide = sans limite (missions répétables).">
            <TextInput name="maxPerMember" type="number" min={1} defaultValue={m?.max_per_member ?? ""} />
          </F>
          <F label="Validation">
            <Choice
              name="validation"
              defaultValue={m?.validation ?? "manual"}
              options={[
                ["manual", "Vérifiée par l'équipe (preuve)"],
                ["form", "Questionnaire, validé à l'envoi"],
                ["auto", "Automatique (système)"],
              ]}
            />
          </F>
          <F label="Règle automatique" hint="Uniquement pour une mission automatique.">
            <Choice
              name="autoRule"
              defaultValue={m?.auto_rule ?? ""}
              options={[
                ["", "Aucune"],
                ["signup", "Confirmation de l'inscription"],
                ["referral", "Filleul confirmé"],
              ]}
            />
          </F>
          <F label="Preuve demandée" hint="Pour une mission vérifiée par l'équipe.">
            <Choice
              name="proof"
              defaultValue={m?.proof ?? "url"}
              options={[
                ["url", "Un lien"],
                ["text", "Un texte"],
                ["none", "Aucune"],
              ]}
            />
          </F>
          <F label="Questions du questionnaire" hint="Une par ligne. Choix après | séparés par / (sans choix = réponse libre)." wide>
            <TextArea name="questions" rows={4} defaultValue={formatQuestions((m?.questions as { label: string; options: string[] }[]) ?? [])} />
          </F>
          <F label="Lien d'action" hint="Ex. page LinkedIn de SwayCall (https://).">
            <TextInput name="actionUrl" type="url" defaultValue={m?.action_url ?? ""} />
          </F>
          <F label="Texte du lien">
            <TextInput name="actionLabel" maxLength={40} defaultValue={m?.action_label ?? ""} placeholder="Ouvrir LinkedIn" />
          </F>
          <F label="Événement">
            <Choice name="eventId" defaultValue={m?.event_id ?? ""} options={[["", "Aucun"], ...(events ?? []).map((e) => [e.id, e.title] as [string, string])]} />
          </F>
          <F label="Ordre d'affichage">
            <TextInput name="sort" type="number" min={0} max={10000} defaultValue={m?.sort ?? 100} />
          </F>
          <F label="Début (heure de Paris)" hint="Vide = tout de suite.">
            <TextInput name="startsAt" type="datetime-local" defaultValue={local(m?.starts_at ?? null)} />
          </F>
          <F label="Fin (heure de Paris)" hint="Vide = sans fin.">
            <TextInput name="endsAt" type="datetime-local" defaultValue={local(m?.ends_at ?? null)} />
          </F>
          <F label="Statut">
            <Choice name="status" defaultValue={m?.status ?? "draft"} options={STATUS_OPTIONS} />
          </F>
        </AdminForm>
      </div>
    </>
  );
}
