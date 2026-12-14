import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { requireAppContext } from "@/lib/server/session";
import { EmptyState, PageContainer, PageHeader } from "@/components/app/page";
import { NotificationList } from "./notification-list";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const { supabase } = await requireAppContext();
  const { data } = await supabase.from("notifications").select("id, kind, title, body, link, read_at, created_at").order("created_at", { ascending: false }).limit(100);
  const notifications = data ?? [];
  return (
    <PageContainer width="narrow">
      <PageHeader title="Notifications" description="Les événements importants de ton espace." />
      {notifications.length === 0 ? (
        <EmptyState icon={Bell} title="Aucune notification" description="Tu seras prévenu·e ici quand un appel est terminé, une transcription disponible ou un document importé." />
      ) : (
        <NotificationList notifications={notifications} />
      )}
    </PageContainer>
  );
}
