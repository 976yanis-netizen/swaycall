import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, History } from "lucide-react";
import { CALL_OUTCOMES, DEFAULT_TIME_ZONE, isoToZonedLocal } from "@swaycall/shared";
import { requireAppContext } from "@/lib/server/session";
import { logError } from "@/lib/server/log";
import { PageContainer, PageHeader } from "@/components/app/page";
import { PreparationForm, type PreparationValues } from "../preparation-form";

export const metadata: Metadata = { title: "Préparation" };

const dayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: DEFAULT_TIME_ZONE, day: "numeric", month: "long", year: "numeric" });

/** Échappe les jokers d'ILIKE : la recherche porte sur le nom exact saisi par l'utilisateur. */
const exact = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export default async function PreparationPage({ params }: PageProps<"/preparation/[id]">) {
  const { id } = await params;
  const { supabase, workspaceId } = await requireAppContext();
  const [{ data: prep }, { data: offers }, { data: copilots }] = await Promise.all([
    supabase.from("call_preparations").select("*").eq("id", id).eq("workspace_id", workspaceId).maybeSingle(),
    supabase.from("offers").select("id, name").eq("workspace_id", workspaceId).order("name"),
    supabase.from("copilot_profiles").select("id, name, is_default").eq("workspace_id", workspaceId).order("name"),
  ]);
  if (!prep) notFound();

  const text = (v: string | null) => v ?? "";
  const initial: PreparationValues = {
    title: text(prep.title),
    prospect_name: text(prep.prospect_name),
    prospect_company: text(prep.prospect_company),
    prospect_website: text(prep.prospect_website),
    meeting_type: text(prep.meeting_type),
    context: text(prep.context),
    known_info: text(prep.known_info),
    objective: text(prep.objective),
    notes: text(prep.notes),
    offer_id: text(prep.offer_id),
    copilot_profile_id: text(prep.copilot_profile_id),
    objections_to_anticipate: text(prep.objections_to_anticipate),
    scheduled_at: prep.scheduled_at ? isoToZonedLocal(prep.scheduled_at, DEFAULT_TIME_ZONE) : "",
    duration_minutes: prep.duration_minutes ? String(prep.duration_minutes) : "",
    meeting_url: text(prep.meeting_url),
    calendar_event_id: text(prep.calendar_event_id),
  };
  const heading = prep.title || [prep.prospect_name, prep.prospect_company].filter(Boolean).join(" · ") || "Préparation";

  // Historique avec ce prospect : uniquement les appels portant exactement le même nom (et la même entreprise si elle est connue).
  let history: { id: string; title: string; started_at: string; outcome: string | null }[] = [];
  const name = prep.prospect_name?.trim();
  if (name) {
    let q = supabase
      .from("calls")
      .select("id, title, started_at, outcome")
      .eq("workspace_id", workspaceId)
      .ilike("prospect_name", exact(name))
      .order("started_at", { ascending: false })
      .limit(5);
    const company = prep.prospect_company?.trim();
    if (company) q = q.ilike("prospect_company", exact(company));
    const { data, error } = await q;
    if (error) logError("preparation.historique", error);
    history = data ?? [];
  }

  return (
    <PageContainer width="narrow">
      <PageHeader title={heading} description="Les modifications sont enregistrées automatiquement." />
      {history.length > 0 && (
        <section className="mb-6 rounded-2xl border bg-card p-4 shadow-xs" aria-labelledby="historique-titre">
          <h2 id="historique-titre" className="flex items-center gap-2 text-[14px] font-bold">
            <History className="size-4 text-muted-foreground" /> Déjà échangé avec {name}
          </h2>
          <ul className="mt-2 divide-y">
            {history.map((c) => (
              <li key={c.id}>
                <Link href={`/appels/${c.id}`} className="flex items-center justify-between gap-3 rounded-lg px-1 py-2 text-[13.5px] hover:bg-muted/60">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{c.title}</span>
                    <span className="text-muted-foreground">
                      {dayFmt.format(new Date(c.started_at))}
                      {c.outcome && ` · ${CALL_OUTCOMES.find((o) => o.value === c.outcome)?.label ?? ""}`}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <PreparationForm id={prep.id} initial={initial} offers={offers ?? []} copilots={copilots ?? []} />
    </PageContainer>
  );
}
