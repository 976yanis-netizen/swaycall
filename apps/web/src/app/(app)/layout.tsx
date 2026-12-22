import { redirect } from "next/navigation";
import { Sidebar } from "@/components/app/sidebar";
import { SectionTopbar } from "@/components/app/section-topbar";
import { requireAppContext } from "@/lib/server/session";
import { assistantEngineId } from "@/lib/server/env";
import { AssistantProvider } from "@/components/assistant/assistant-provider";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { MainPanel } from "@/components/assistant/main-panel";
import { ProductTourProvider } from "@/components/product-tour/product-tour-provider";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireAppContext();
  if (!ctx.profile.onboarding_completed_at) redirect("/onboarding");

  const [{ count: unread }, { count: extensionSessions }, tour] = await Promise.all([
    ctx.supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    ctx.supabase
      .from("extension_sessions")
      .select("id", { count: "exact", head: true })
      .is("revoked_at", null)
      .gt("refresh_expires_at", new Date().toISOString()),
    ctx.supabase.from("user_preferences").select("product_tour_seen_at").eq("user_id", ctx.user.id).maybeSingle(),
  ]);
  const extension = extensionSessions === null ? null : extensionSessions > 0;
  // Lecture en échec : on n'ouvre rien, la visite reste accessible depuis « Aide et feedback ».
  const tourPending = !tour.error && tour.data?.product_tour_seen_at === null;

  return (
    // Cadre façon console : la barre latérale noire entoure le contenu, qui défile seul dans un panneau blanc arrondi.
    <AssistantProvider mode={assistantEngineId()}>
      <ProductTourProvider autoStart={tourPending} firstName={ctx.profile.first_name} extension={extension}>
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
          {/* L'assistant s'ouvre à droite, dans un second panneau blanc posé dans le même cadre. */}
          <div className="flex min-w-0 flex-1 gap-2 py-2 pr-2">
            <MainPanel>
              <SectionTopbar extension={extension} unread={unread ?? 0} />
              {children}
            </MainPanel>
            <AssistantPanel />
          </div>
        </div>
      </ProductTourProvider>
    </AssistantProvider>
  );
}
