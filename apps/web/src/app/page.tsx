import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";
import { alternates } from "@/components/landing/i18n";
import { getCurrentUser } from "@/lib/server/session";

const title = "SwayCall · Le copilote de tes rendez-vous de vente";
const description =
  "SwayCall écoute tes rendez-vous Google Meet et te souffle, en direct, la bonne réplique : objections, questions, signaux d'achat.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  // L'image d'aperçu (le hero) vient de opengraph-image.jpg, à régénérer si le hero change.
  openGraph: { type: "website", siteName: "SwayCall", locale: "fr_FR", url: "/", title, description },
  twitter: { card: "summary_large_image", title, description },
  alternates: alternates("home", "fr"),
};

/** Page d'accueil publique. Connecté, les boutons mènent directement à l'espace. */
export default async function RootPage() {
  const user = await getCurrentUser();
  return <LandingPage signedIn={Boolean(user)} locale="fr" />;
}
