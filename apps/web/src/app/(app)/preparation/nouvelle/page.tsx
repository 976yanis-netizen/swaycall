import type { Metadata } from "next";
import { requireAppContext } from "@/lib/server/session";
import { PageContainer, PageHeader } from "@/components/app/page";
import { EMPTY_PREPARATION, PreparationForm } from "../preparation-form";

export const metadata: Metadata = { title: "Préparer un appel" };

export default async function NewPreparationPage() {
  const { supabase } = await requireAppContext();
  const [{ data: offers }, { data: copilots }] = await Promise.all([
    supabase.from("offers").select("id, name").order("name"),
    supabase.from("copilot_profiles").select("id, name, is_default").order("name"),
  ]);
  return (
    <PageContainer width="narrow">
      <PageHeader title="Préparer un appel" description="Aucun champ n'est obligatoire : renseigne ce que tu sais." />
      <PreparationForm initial={EMPTY_PREPARATION} offers={offers ?? []} copilots={copilots ?? []} />
    </PageContainer>
  );
}
