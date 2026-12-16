import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";
import { alternates } from "@/components/landing/i18n";
import { getCurrentUser } from "@/lib/server/session";

export const metadata: Metadata = {
  title: { absolute: "SwayCall · The copilot for your sales meetings" },
  description:
    "SwayCall listens to your Google Meet calls and whispers the right reply, live: objections, questions, buying signals.",
  alternates: alternates("home", "en"),
};

/** Version anglaise de la page d'accueil publique. */
export default async function EnglishRootPage() {
  const user = await getCurrentUser();
  return <LandingPage signedIn={Boolean(user)} locale="en" />;
}
