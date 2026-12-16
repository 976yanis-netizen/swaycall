import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";
import { alternates } from "@/components/landing/i18n";
import { getCurrentUser } from "@/lib/server/session";

export const metadata: Metadata = {
  title: { absolute: "SwayCall · Le copilote de tes rendez-vous de vente" },
  description:
    "SwayCall écoute tes rendez-vous Google Meet et te souffle, en direct, la bonne réplique : objections, questions, signaux d'achat.",
  alternates: alternates("home", "fr"),
};

/** Page d'accueil publique. Connecté, les boutons mènent directement à l'espace. */
export default async function RootPage() {
  const user = await getCurrentUser();
  return <LandingPage signedIn={Boolean(user)} locale="fr" />;
}
