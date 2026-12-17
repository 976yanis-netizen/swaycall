import type { Metadata } from "next";
import { requireAppContext } from "@/lib/server/session";
import { loadHomeView } from "./dashboard-data";
import { HomeDashboard } from "./home-dashboard";

export const metadata: Metadata = { title: "Accueil" };

export default async function HomePage() {
  const ctx = await requireAppContext();
  const view = await loadHomeView(ctx);
  return <HomeDashboard view={view} />;
}
