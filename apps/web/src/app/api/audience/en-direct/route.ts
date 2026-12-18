import { getCurrentUser } from "@/lib/server/session";
import { isAppAdmin } from "@/lib/server/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { logError } from "@/lib/server/log";

/** Visiteurs présents en ce moment, pour le tableau Audience. Réservé aux comptes de app_admins. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || !(await isAppAdmin(user.id))) return Response.json({ error: "not_found" }, { status: 404 });
  const { data, error } = await createAdminClient().rpc("site_live");
  if (error) {
    logError("audience.direct", error);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json(data, { headers: { "cache-control": "no-store" } });
}
