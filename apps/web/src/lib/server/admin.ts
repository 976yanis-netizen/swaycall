import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { logError } from "@/lib/server/log";

/** Compte autorisé à voir le tableau de bord interne (table app_admins). En cas d'erreur, on refuse. */
export const isAppAdmin = cache(async (userId: string): Promise<boolean> => {
  try {
    const { data, error } = await createAdminClient().from("app_admins").select("user_id").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    return Boolean(data);
  } catch (e) {
    logError("admin", e);
    return false;
  }
});
