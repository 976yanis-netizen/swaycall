import type { Metadata } from "next";
import { requireAppContext } from "@/lib/server/session";
import { ACTIVITY_PERIODS, loadHomeView } from "./dashboard-data";
import { HomeDashboard } from "./home-dashboard";

export const metadata: Metadata = { title: "Accueil" };

export default async function HomePage({ searchParams }: PageProps<"/accueil">) {
  const ctx = await requireAppContext();
  const { periode } = await searchParams;
  const days = ACTIVITY_PERIODS.find((p) => String(p) === periode) ?? 30;
  const view = await loadHomeView(ctx, days);
  return <HomeDashboard view={view} />;
}
