"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { AlertTriangle, Bell, CheckCheck, FileCheck2, PartyPopper, PhoneCall, Puzzle, ScrollText, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { deleteNotification, markAllNotificationsRead, markNotificationRead } from "@/lib/actions/notifications";

const ICONS: Record<string, LucideIcon> = {
  welcome: PartyPopper,
  onboarding: Bell,
  extension_connected: Puzzle,
  call_completed: PhoneCall,
  transcript_ready: ScrollText,
  knowledge_imported: FileCheck2,
  processing_error: AlertTriangle,
  system: Bell,
};

type N = { id: string; kind: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string };

export function NotificationList({ notifications }: { notifications: N[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [items, apply] = useOptimistic(notifications, (state, action: { type: "read" | "readAll" | "delete"; id?: string }) => {
    if (action.type === "readAll") return state.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() }));
    if (action.type === "delete") return state.filter((n) => n.id !== action.id);
    return state.map((n) => (n.id === action.id ? { ...n, read_at: new Date().toISOString() } : n));
  });
  const unread = items.filter((n) => !n.read_at).length;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[13px] font-semibold text-muted-foreground">{unread > 0 ? `${unread} non lue${unread > 1 ? "s" : ""}` : "Tout est lu"}</p>
        {unread > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              start(async () => {
                apply({ type: "readAll" });
                const r = await markAllNotificationsRead();
                if (!r.ok) toast.error(r.error);
                router.refresh();
              })
            }
          >
            <CheckCheck /> Tout marquer comme lu
          </Button>
        )}
      </div>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
        {items.map((n) => {
          const Icon = ICONS[n.kind] ?? Bell;
          const content = (
            <>
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", n.read_at ? "bg-secondary text-muted-foreground" : "bg-brand-50 text-brand-600")}>
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-[14px]", n.read_at ? "font-semibold text-foreground/80" : "font-bold")}>{n.title}</span>
                {n.body && <span className="block text-[13px] leading-relaxed text-muted-foreground">{n.body}</span>}
                <span className="mt-0.5 block text-[12px] text-muted-foreground">{relativeTime(n.created_at)}</span>
              </span>
              {!n.read_at && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-600" aria-label="Non lue" />}
            </>
          );
          const onOpen = () => {
            if (!n.read_at)
              start(async () => {
                apply({ type: "read", id: n.id });
                await markNotificationRead(n.id);
              });
          };
          return (
            <li key={n.id} className="group relative flex items-start gap-2 pr-3 transition-colors hover:bg-secondary/40">
              {n.link ? (
                <Link href={n.link} onClick={onOpen} className="flex flex-1 items-start gap-3.5 px-4 py-3.5 outline-none focus-visible:bg-secondary/60">
                  {content}
                </Link>
              ) : (
                <button type="button" onClick={onOpen} className="flex flex-1 items-start gap-3.5 px-4 py-3.5 text-left outline-none focus-visible:bg-secondary/60">
                  {content}
                </button>
              )}
              <button
                type="button"
                aria-label="Supprimer la notification"
                onClick={() =>
                  start(async () => {
                    apply({ type: "delete", id: n.id });
                    await deleteNotification(n.id);
                    router.refresh();
                  })
                }
                className="mt-3 grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-secondary hover:text-foreground focus-visible:opacity-100"
              >
                <X className="size-3.5" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
