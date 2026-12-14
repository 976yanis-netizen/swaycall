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
    <div className="flex min-h-svh">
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
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
