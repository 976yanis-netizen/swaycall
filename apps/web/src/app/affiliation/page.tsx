import type { Metadata } from "next";
import { AffiliatePage } from "@/components/landing/affiliate-page";
import { alternates } from "@/components/landing/i18n";
import { getCurrentUser } from "@/lib/server/session";

export const metadata: Metadata = {
  title: "Programme d'affiliation",
  description: "Recommande SwayCall à ton réseau et gagne une commission sur chaque client apporté. Programme bientôt disponible.",
  alternates: alternates("affiliate", "fr"),
};

export default async function AffiliationPage() {
  const user = await getCurrentUser();
  return <AffiliatePage signedIn={Boolean(user)} locale="fr" />;
}
