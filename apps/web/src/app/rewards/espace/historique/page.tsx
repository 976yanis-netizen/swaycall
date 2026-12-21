import { redirect } from "next/navigation";

export default function LegacyRewardsPage() {
  redirect("/rewards/espace?historique=1#historique");
}
