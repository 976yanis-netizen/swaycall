import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/app/page";
import { EMPTY_OFFER, OfferForm } from "../offer-form";

export const metadata: Metadata = { title: "Nouvelle offre" };

export default function NewOfferPage() {
  return (
    <PageContainer width="narrow">
      <PageHeader title="Nouvelle offre" description="Seul le nom est obligatoire. Complète le reste quand tu veux." />
      <OfferForm initial={EMPTY_OFFER} />
    </PageContainer>
  );
}
