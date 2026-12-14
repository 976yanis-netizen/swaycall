import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";
import { getCurrentUser } from "@/lib/server/session";

export const metadata: Metadata = {
  title: { absolute: "SwayCall · Le copilote de tes rendez-vous de vente" },
  description:
    "SwayCall écoute tes rendez-vous Google Meet et te souffle, en direct, la bonne réplique : objections, questions, signaux d'achat.",
};

/** Page d'accueil publique. Connecté, les boutons mènent directement à l'espace. */
export default async function RootPage() {
  const user = await getCurrentUser();
  return <LandingPage signedIn={Boolean(user)} />;
}
