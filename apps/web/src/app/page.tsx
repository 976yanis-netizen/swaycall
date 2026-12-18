import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";
import { alternates } from "@/components/landing/i18n";
import { getCurrentUser } from "@/lib/server/session";

const title = "SwayCall · Le copilote de tes rendez-vous de vente";
const description =
  "SwayCall écoute tes rendez-vous Google Meet et te souffle, en direct, la bonne réplique : objections, questions, signaux d'achat.";

export const metadata: Metadata = {
  robots: { index: true, follow: true },
  title: { absolute: title },
  description,
  // Les visuels de partage de chaque langue reprennent le logo et les portraits SwayCall.
  openGraph: { type: "website", siteName: "SwayCall", locale: "fr_FR", url: "/", title, description },
  twitter: { card: "summary_large_image", title, description },
  alternates: alternates("home", "fr"),
};

/** Page d'accueil publique. Connecté, les boutons mènent directement à l'espace. */
export default async function RootPage() {
  const user = await getCurrentUser();
  return <LandingPage signedIn={Boolean(user)} locale="fr" />;
}
