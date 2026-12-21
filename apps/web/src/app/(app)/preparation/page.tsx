import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { requireAppContext } from "@/lib/server/session";
import { EmptyState, PageContainer, PageHeader } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { formatDateTime, relativeTime } from "@/lib/format";

export const metadata: Metadata = { title: "Préparation d'appel" };

export default async function PreparationsPage() {
  const { supabase } = await requireAppContext();
  const { data: preps } = await supabase
    .from("call_preparations")
    .select("id, title, prospect_name, prospect_company, objective, used_at, updated_at, scheduled_at, offers(name), copilot_profiles(name)")
    .order("updated_at", { ascending: false })
    .limit(100);

  return (
    <PageContainer>
      <PageHeader
        title="Préparation d'appel"
        description="Prépare ton rendez-vous en quelques champs : ton copilote les retrouvera dans l'extension, au moment de démarrer."
        actions={
          preps && preps.length > 0 ? (
            <Button asChild size="page">
              <Link href="/preparation/nouvelle">
                <Plus /> Préparer un rendez-vous
              </Link>
            </Button>
          ) : null
        }
      />
      {!preps || preps.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Aucune préparation"
          description="Renseigne le prospect, le contexte et l'objectif de ton prochain rendez-vous. Aucun champ n'est obligatoire."
          action={
            <Button asChild>
              <Link href="/preparation/nouvelle">
                <Plus /> Préparer mon prochain appel
              </Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3">
          {preps.map((p) => (
            <li key={p.id}>
              <Link
                href={`/preparation/${p.id}`}
                className="flex items-center gap-4 rounded-2xl border bg-card px-5 py-4 shadow-xs transition-[transform,border-color,box-shadow] hover:-translate-y-px hover:border-brand-200 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <ClipboardList className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold">
                    {p.title || [p.prospect_name, p.prospect_company].filter(Boolean).join(" · ") || "Rendez-vous sans titre"}
                  </span>
                  <span className="block truncate text-[13px] text-muted-foreground">{p.objective || "Objectif non renseigné"}</span>
                </span>
                <span className="hidden flex-wrap justify-end gap-1.5 md:flex">
                  {p.offers?.name && <span className="rounded-md bg-secondary px-2 py-0.5 text-[12px] font-semibold">{p.offers.name}</span>}
                  {p.copilot_profiles?.name && <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[12px] font-semibold text-brand-700">{p.copilot_profiles.name}</span>}
                </span>
                <span className="w-32 text-right text-[13px] text-muted-foreground">
                  {p.used_at ? "Utilisée" : p.scheduled_at ? <span className="font-semibold text-foreground">{formatDateTime(p.scheduled_at)}</span> : relativeTime(p.updated_at)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
