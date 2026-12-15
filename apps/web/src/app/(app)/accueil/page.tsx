import type { Metadata } from "next";
import { requireAppContext } from "@/lib/server/session";
import { loadHomeView } from "./dashboard-data";
import { parsePeriod } from "./home-rules";
import { HomeDashboard } from "./home-dashboard";

export const metadata: Metadata = { title: "Accueil" };

export default async function HomePage({ searchParams }: PageProps<"/accueil">) {
  const [ctx, sp] = await Promise.all([requireAppContext(), searchParams]);
  const view = await loadHomeView(ctx, parsePeriod(sp.periode));
  return <HomeDashboard view={view} />;
}
