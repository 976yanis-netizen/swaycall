import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";
import { redirect } from "next/navigation";
import { alternates, ENGLISH_ENABLED } from "@/components/landing/i18n";
import { getCurrentUser } from "@/lib/server/session";

const title = "SwayCall · The copilot for your sales meetings";
const description =
  "SwayCall listens to your Google Meet calls and whispers the right reply, live: objections, questions, buying signals.";

export const metadata: Metadata = {
  robots: { index: true, follow: true },
  title: { absolute: title },
  description,
  // Les visuels de partage de chaque langue reprennent le logo et les portraits SwayCall.
  openGraph: { type: "website", siteName: "SwayCall", locale: "en_US", url: "/en", title, description },
  twitter: { card: "summary_large_image", title, description },
  alternates: alternates("home", "en"),
};

/** Version anglaise de la page d'accueil publique. */
export default async function EnglishRootPage() {
  if (!ENGLISH_ENABLED) redirect("/");
  const user = await getCurrentUser();
  return <LandingPage signedIn={Boolean(user)} locale="en" />;
}
