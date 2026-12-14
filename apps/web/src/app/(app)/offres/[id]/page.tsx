import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAppContext } from "@/lib/server/session";
import { PageContainer, PageHeader } from "@/components/app/page";
import { OfferForm, type OfferValues } from "../offer-form";

export const metadata: Metadata = { title: "Offre" };

export default async function OfferPage({ params }: PageProps<"/offres/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAppContext();
  const { data: offer } = await supabase.from("offers").select("*").eq("id", id).maybeSingle();
  if (!offer) notFound();

  const initial: OfferValues = {
    name: offer.name,
    description: offer.description ?? "",
    price_label: offer.price_label ?? "",
    ideal_customer: offer.ideal_customer ?? "",
    problems: offer.problems ?? "",
    benefits: offer.benefits ?? "",
    features: offer.features ?? "",
    selling_points: offer.selling_points ?? "",
    differentiators: offer.differentiators ?? "",
    guarantees: offer.guarantees ?? "",
    objections: Array.isArray(offer.objections) ? (offer.objections as OfferValues["objections"]) : [],
    notes: offer.notes ?? "",
  };

  return (
    <PageContainer width="narrow">
      <PageHeader title={offer.name} description="Les modifications sont enregistrées automatiquement." />
      <OfferForm id={offer.id} initial={initial} />
    </PageContainer>
  );
}
