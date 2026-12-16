import type { Metadata } from "next";
import { AffiliatePage } from "@/components/landing/affiliate-page";
import { alternates } from "@/components/landing/i18n";
import { getCurrentUser } from "@/lib/server/session";

export const metadata: Metadata = {
  title: "Affiliate program",
  description: "Recommend SwayCall to your network and earn a commission on every client you bring. Program coming soon.",
  alternates: alternates("affiliate", "en"),
};

export default async function AffiliatePageEn() {
  const user = await getCurrentUser();
  return <AffiliatePage signedIn={Boolean(user)} locale="en" />;
}
