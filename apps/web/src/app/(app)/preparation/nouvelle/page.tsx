import type { Metadata } from "next";
import { DEFAULT_TIME_ZONE, isoToZonedLocal } from "@swaycall/shared";
import { requireAppContext } from "@/lib/server/session";
import { PageContainer, PageHeader } from "@/components/app/page";
import { EMPTY_PREPARATION, PreparationForm, type PreparationValues } from "../preparation-form";

export const metadata: Metadata = { title: "Préparer un rendez-vous" };

export default async function NewPreparationPage({ searchParams }: PageProps<"/preparation/nouvelle">) {
  const [{ supabase, workspaceId }, sp] = await Promise.all([requireAppContext(), searchParams]);
  const eventId = typeof sp.evenement === "string" && /^[0-9a-f-]{36}$/i.test(sp.evenement) ? sp.evenement : null;
  const [{ data: offers }, { data: copilots }, event] = await Promise.all([
    supabase.from("offers").select("id, name").eq("workspace_id", workspaceId).order("name"),
    supabase.from("copilot_profiles").select("id, name, is_default").eq("workspace_id", workspaceId).order("name"),
    eventId
      ? supabase
          .from("calendar_events")
          .select("id, title, starts_at, ends_at, meeting_url, prospect_name, prospect_company")
          .eq("id", eventId)
          .eq("workspace_id", workspaceId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  // Pré-remplissage depuis l'événement d'agenda : seulement ce que l'agenda fournit réellement.
  let initial: PreparationValues = EMPTY_PREPARATION;
  const ev = event.data;
  if (ev) {
    const minutes = ev.ends_at ? Math.round((new Date(ev.ends_at).getTime() - new Date(ev.starts_at).getTime()) / 60_000) : null;
    initial = {
      ...EMPTY_PREPARATION,
      title: ev.title ?? "",
      prospect_name: ev.prospect_name ?? "",
      prospect_company: ev.prospect_company ?? "",
      scheduled_at: isoToZonedLocal(ev.starts_at, DEFAULT_TIME_ZONE),
      duration_minutes: minutes && minutes >= 5 && minutes <= 600 ? String(minutes) : "",
      meeting_url: ev.meeting_url?.startsWith("https://") ? ev.meeting_url : "",
      calendar_event_id: ev.id,
    };
  }

  return (
    <PageContainer width="narrow">
      <PageHeader
        title="Préparer un rendez-vous"
        description={ev ? "Les informations de ton agenda sont déjà renseignées. Complète le reste : aucun champ n'est obligatoire." : "Aucun champ n'est obligatoire : renseigne ce que tu sais."}
      />
      <PreparationForm initial={initial} offers={offers ?? []} copilots={copilots ?? []} />
    </PageContainer>
  );
}
