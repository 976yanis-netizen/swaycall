import type { Metadata } from "next";
import { isoToZonedLocal } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { saveEvent } from "@/lib/actions/rewards-admin";
import { AdminForm } from "@/components/rewards/admin/ui";
import { Choice, F, STATUS_OPTIONS, TextArea, TextInput } from "@/components/rewards/admin/fields";

export const metadata: Metadata = { title: "Événements" };
const local = (iso: string) => isoToZonedLocal(iso, "Europe/Paris");

function EventForm({ e }: { e?: { id: string; title: string; description: string; starts_at: string; ends_at: string; multiplier: number; status: string } }) {
  return (
    <AdminForm action={saveEvent} className="grid gap-4 sm:grid-cols-2" submit={e ? "Enregistrer" : "Créer l'événement"}>
      {e && <input type="hidden" name="id" value={e.id} />}
      <F label="Titre">
        <TextInput name="title" required maxLength={80} defaultValue={e?.title} placeholder="Semaine de lancement" />
      </F>
      <F label="Multiplicateur de points" hint="Appliqué aux missions liées pendant l'événement (1 à 5).">
        <TextInput name="multiplier" type="number" step="0.25" min={1} max={5} required defaultValue={e?.multiplier ?? 2} />
      </F>
      <F label="Description" wide>
        <TextArea name="description" maxLength={600} defaultValue={e?.description} />
      </F>
      <F label="Début (heure de Paris)">
        <TextInput name="startsAt" type="datetime-local" required defaultValue={e ? local(e.starts_at) : ""} />
      </F>
      <F label="Fin (heure de Paris)">
        <TextInput name="endsAt" type="datetime-local" required defaultValue={e ? local(e.ends_at) : ""} />
      </F>
      <F label="Statut">
        <Choice name="status" defaultValue={e?.status ?? "draft"} options={STATUS_OPTIONS} />
      </F>
    </AdminForm>
  );
}

export default async function EventsPage() {
  const { data: events } = await createAdminClient().from("rewards_events").select("*").order("starts_at", { ascending: false });
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Événements</h2>
          <p>Un événement regroupe des missions limitées dans le temps. Relie une mission à un événement depuis sa fiche ; elle apparaît dans « Événements » côté membre.</p>
        </div>
      </div>
      <div className="rw-card mt-6">
        <h3 className="mb-4">Nouvel événement</h3>
        <EventForm />
      </div>
      {events?.map((e) => (
        <div key={e.id} className="rw-card mt-4">
          <h3 className="mb-4">{e.title}</h3>
          <EventForm e={e} />
        </div>
      ))}
    </>
  );
}
