import { redirect } from "next/navigation";
import { Sidebar } from "@/components/app/sidebar";
import { requireAppContext } from "@/lib/server/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireAppContext();
  if (!ctx.profile.onboarding_completed_at) redirect("/onboarding");

  const [{ count: unread }, { count: extensionSessions }] = await Promise.all([
    ctx.supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    ctx.supabase
      .from("extension_sessions")
      .select("id", { count: "exact", head: true })
      .is("revoked_at", null)
      .gt("refresh_expires_at", new Date().toISOString()),
  ]);

  return (
    // Cadre façon console : la barre latérale noire entoure le contenu, qui défile seul dans un panneau blanc arrondi.
    <div className="flex h-svh overflow-hidden bg-sidebar">
      <Sidebar
        user={{
          firstName: ctx.profile.first_name,
          lastName: ctx.profile.last_name,
          email: ctx.user.email ?? "",
          avatarUrl: ctx.profile.avatar_url,
        }}
        unreadCount={unread ?? 0}
        extensionConnected={(extensionSessions ?? 0) > 0}
      />
      <div className="flex min-w-0 flex-1 py-2 pr-2">
        <div className="sc-scroll min-w-0 flex-1 overflow-y-auto rounded-xl bg-background shadow-[0_0_0_1px_rgb(0_0_0/0.08)]">
          {children}
        </div>
      </div>
    </div>
  );
}
