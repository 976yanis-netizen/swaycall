import "server-only";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/server/session";
import { isAppAdmin } from "@/lib/server/admin";

/** Pages d'administration Rewards : compte SwayCall inscrit dans app_admins, sinon 404 (on ne révèle pas la page). */
export async function requireRewardsAdmin() {
  const user = await getCurrentUser();
  if (!user || !(await isAppAdmin(user.id))) notFound();
  return user;
}
