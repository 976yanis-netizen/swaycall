import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";
import { alternates } from "@/components/landing/i18n";
import { getCurrentUser } from "@/lib/server/session";

const title = "SwayCall · The copilot for your sales meetings";
const description =
  "SwayCall listens to your Google Meet calls and whispers the right reply, live: objections, questions, buying signals.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  // L'image d'aperçu (le hero) vient de opengraph-image.jpg, à régénérer si le hero change.
  openGraph: { type: "website", siteName: "SwayCall", locale: "en_US", url: "/en", title, description },
  twitter: { card: "summary_large_image", title, description },
  alternates: alternates("home", "en"),
};

/** Version anglaise de la page d'accueil publique. */
export default async function EnglishRootPage() {
  const user = await getCurrentUser();
  return <LandingPage signedIn={Boolean(user)} locale="en" />;
}
