import type { Metadata } from "next";
import Link from "next/link";
import { Package, Plus } from "lucide-react";
import { requireAppContext } from "@/lib/server/session";
import { EmptyState, PageContainer, PageHeader } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { relativeTime } from "@/lib/format";
import { OfferCardMenu } from "./offer-card-menu";

export const metadata: Metadata = { title: "Mes offres" };

export default async function OffersPage() {
  const { supabase } = await requireAppContext();
  const { data: offers } = await supabase
    .from("offers")
    .select("id, name, description, price_label, objections, updated_at, copilot_profile_offers(copilot_profile_id)")
    .order("updated_at", { ascending: false });

  return (
    <PageContainer>
      <PageHeader
        title="Mes offres"
        description="Décris ce que tu vends : ton copilote s'appuiera sur ces informations pendant tes rendez-vous."
        actions={
          offers && offers.length > 0 ? (
            <Button asChild size="page">
              <Link href="/offres/nouvelle">
                <Plus /> Nouvelle offre
              </Link>
            </Button>
          ) : null
        }
      />
      {!offers || offers.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Aucune offre pour l'instant"
          description="Ajoute ta première offre : un nom suffit pour commencer, tu pourras la compléter à tout moment."
          action={
            <Button asChild>
              <Link href="/offres/nouvelle">
                <Plus /> Ajouter une offre
              </Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 @lg:grid-cols-2 @5xl:grid-cols-3">
          {offers.map((o) => {
            const objectionCount = Array.isArray(o.objections) ? o.objections.length : 0;
            const copilotCount = o.copilot_profile_offers?.length ?? 0;
            return (
              <li key={o.id} className="group relative flex flex-col rounded-2xl border bg-card p-5 shadow-xs transition-[transform,border-color,box-shadow] hover:-translate-y-px hover:border-brand-200 hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Package className="size-5" />
                  </span>
                  <OfferCardMenu id={o.id} name={o.name} />
                </div>
                <Link href={`/offres/${o.id}`} className="mt-4 outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring">
                  <h2 className="text-[16px] font-bold">{o.name}</h2>
                </Link>
                {o.price_label && <p className="mt-0.5 text-[14px] font-semibold text-brand-700">{o.price_label}</p>}
                <p className="mt-2 line-clamp-2 flex-1 text-[14px] leading-relaxed text-muted-foreground">
                  {o.description || "Pas encore de description."}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-medium text-muted-foreground">
                  <span>
                    {objectionCount} objection{objectionCount > 1 ? "s" : ""}
                  </span>
                  <span aria-hidden>·</span>
                  <span>
                    {copilotCount} copilote{copilotCount > 1 ? "s" : ""}
                  </span>
                  <span aria-hidden>·</span>
                  <span>Modifiée {relativeTime(o.updated_at)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PageContainer>
  );
}
