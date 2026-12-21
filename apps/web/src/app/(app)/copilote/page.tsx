import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles, Star } from "lucide-react";
import { MEETING_TYPES, TONES } from "@swaycall/shared";
import { requireAppContext } from "@/lib/server/session";
import { EmptyState, PageContainer, PageHeader } from "@/components/app/page";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { CopilotTabs } from "./tabs";
import { NewCopilotDialog } from "./new-copilot-dialog";
import { CopilotCardMenu } from "./copilot-card-menu";

export const metadata: Metadata = { title: "Mon copilote" };

export default async function CopilotPage() {
  const { supabase } = await requireAppContext();
  const { data: profiles } = await supabase
    .from("copilot_profiles")
    .select("id, name, description, meeting_type, tone, is_default, instructions, updated_at, copilot_profile_offers(offer_id)")
    .order("is_default", { ascending: false })
    .order("updated_at", { ascending: false });

  return (
    <PageContainer>
      <PageHeader
        title="Mon copilote"
        description="Adapte le comportement de ton copilote à chaque type de rendez-vous."
        actions={profiles && profiles.length > 0 ? <NewCopilotDialog /> : null}
      />
      <CopilotTabs active="profils" />
      {!profiles || profiles.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Crée ton premier profil de copilote"
          description="Un profil définit l'objectif, le ton et les règles de ton copilote. Pars d'un modèle, puis personnalise-le."
          action={<NewCopilotDialog label="Créer un profil" />}
        />
      ) : (
        <ul className="grid gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {profiles.map((p) => (
            <li key={p.id} className="relative flex flex-col rounded-2xl border bg-card p-5 shadow-xs transition-[transform,border-color,box-shadow] hover:-translate-y-px hover:border-brand-200 hover:shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <CopilotOrb size={40} state={p.is_default ? "ready" : "idle"} />
                <div className="flex items-center gap-1">
                  {p.is_default && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[12px] font-bold text-brand-700">
                      <Star className="size-3 fill-current" /> Par défaut
                    </span>
                  )}
                  <CopilotCardMenu id={p.id} name={p.name} isDefault={p.is_default} />
                </div>
              </div>
              <Link href={`/copilote/${p.id}`} className="mt-4 outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring">
                <h2 className="text-[16px] font-bold">{p.name}</h2>
              </Link>
              <p className="mt-1.5 line-clamp-2 flex-1 text-[14px] leading-relaxed text-muted-foreground">{p.description || "Pas de description."}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {p.meeting_type && (
                  <Tag>{MEETING_TYPES.find((m) => m.value === p.meeting_type)?.label ?? p.meeting_type}</Tag>
                )}
                {p.tone && <Tag>{TONES.find((t) => t.value === p.tone)?.label ?? p.tone}</Tag>}
                <Tag>
                  {p.instructions.length} instruction{p.instructions.length > 1 ? "s" : ""}
                </Tag>
                <Tag>
                  {p.copilot_profile_offers.length} offre{p.copilot_profile_offers.length > 1 ? "s" : ""}
                </Tag>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md bg-secondary px-2 py-0.5 text-[12px] font-semibold text-secondary-foreground">{children}</span>;
}
