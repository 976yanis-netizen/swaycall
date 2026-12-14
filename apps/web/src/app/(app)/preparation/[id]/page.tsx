import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAppContext } from "@/lib/server/session";
import { PageContainer, PageHeader } from "@/components/app/page";
import { PreparationForm, type PreparationValues } from "../preparation-form";

export const metadata: Metadata = { title: "Préparation" };

export default async function PreparationPage({ params }: PageProps<"/preparation/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAppContext();
  const [{ data: prep }, { data: offers }, { data: copilots }] = await Promise.all([
    supabase.from("call_preparations").select("*").eq("id", id).maybeSingle(),
    supabase.from("offers").select("id, name").order("name"),
    supabase.from("copilot_profiles").select("id, name, is_default").order("name"),
  ]);
  if (!prep) notFound();
  const keys = Object.keys({
    title: 0, prospect_name: 0, prospect_company: 0, prospect_website: 0, meeting_type: 0, context: 0,
    known_info: 0, objective: 0, notes: 0, offer_id: 0, copilot_profile_id: 0,
  }) as (keyof PreparationValues)[];
  const initial = Object.fromEntries(keys.map((k) => [k, (prep[k] as string | null) ?? ""])) as unknown as PreparationValues;
  const heading = prep.title || [prep.prospect_name, prep.prospect_company].filter(Boolean).join(" · ") || "Préparation";

  return (
    <PageContainer width="narrow">
      <PageHeader title={heading} description="Les modifications sont enregistrées automatiquement." />
      <PreparationForm id={prep.id} initial={initial} offers={offers ?? []} copilots={copilots ?? []} />
    </PageContainer>
  );
}
