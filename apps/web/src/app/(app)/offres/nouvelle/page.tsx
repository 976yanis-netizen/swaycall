import type { Metadata } from "next";
import { EMPTY_OFFER, OfferForm } from "../offer-form";

export const metadata: Metadata = { title: "Nouvelle offre" };

export default function NewOfferPage() {
  return <OfferForm initial={EMPTY_OFFER} />;
}
