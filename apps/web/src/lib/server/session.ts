import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Utilisateur courant (vérifié auprès de Supabase Auth), mémorisé pour la requête. */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
});

export interface AppContext {
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
  profile: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
    onboarding_step: string;
    onboarding_completed_at: string | null;
  };
  workspaceId: string;
  workspaceName: string;
}

/** Contexte complet d'une page privée. Redirige vers la connexion si nécessaire. */
export const requireAppContext = cache(async (): Promise<AppContext> => {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  const supabase = await createClient();
  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, first_name, last_name, avatar_url, onboarding_step, onboarding_completed_at")
      .eq("id", user.id)
      .single(),
    supabase.from("workspace_members").select("workspace_id, workspaces(name)").eq("user_id", user.id).single(),
  ]);
  if (!profile || !membership) {
    // Compte incomplet (ne devrait pas arriver : créé par trigger à l'inscription).
    redirect("/auth/erreur?raison=compte");
  }
  return {
    supabase,
    user,
    profile,
    workspaceId: membership.workspace_id,
    workspaceName: (membership.workspaces as { name: string } | null)?.name ?? "Mon espace",
  };
});

/** Pour les Server Actions : renvoie null au lieu de rediriger. */
export async function getActionContext() {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .single();
  if (!membership) return null;
  return { supabase, user, workspaceId: membership.workspace_id };
}
