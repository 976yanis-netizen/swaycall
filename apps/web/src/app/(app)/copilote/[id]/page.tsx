import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KNOWLEDGE_KINDS } from "@swaycall/shared";
import { requireAppContext } from "@/lib/server/session";
import { PageContainer, PageHeader } from "@/components/app/page";
import { CopilotForm } from "../copilot-form";

export const metadata: Metadata = { title: "Profil de copilote" };

export default async function CopilotProfilePage({ params }: PageProps<"/copilote/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAppContext();
  const [{ data: profile }, { data: offers }, { data: knowledge }] = await Promise.all([
    supabase
      .from("copilot_profiles")
      .select("*, copilot_profile_offers(offer_id), copilot_profile_knowledge(knowledge_source_id)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("offers").select("id, name, price_label").order("name"),
    supabase.from("knowledge_sources").select("id, title, kind").order("title"),
  ]);
  if (!profile) notFound();

  return (
    <PageContainer width="narrow">
      <PageHeader title={profile.name} description="Les modifications sont enregistrées automatiquement." />
      <CopilotForm
        id={profile.id}
        isDefault={profile.is_default}
        initial={{
          name: profile.name,
          description: profile.description ?? "",
          meeting_type: profile.meeting_type ?? "other",
          main_goal: profile.main_goal ?? "",
          tone: profile.tone ?? "direct",
          methodology: profile.methodology ?? "none",
          behavior: (profile.behavior ?? {}) as Record<string, boolean | string>,
          instructions: profile.instructions ?? [],
          offer_ids: profile.copilot_profile_offers.map((o) => o.offer_id),
          knowledge_ids: profile.copilot_profile_knowledge.map((k) => k.knowledge_source_id),
        }}
        offers={(offers ?? []).map((o) => ({ id: o.id, label: o.name, hint: o.price_label }))}
        knowledge={(knowledge ?? []).map((k) => ({ id: k.id, label: k.title, hint: KNOWLEDGE_KINDS.find((x) => x.value === k.kind)?.label }))}
      />
    </PageContainer>
  );
}
