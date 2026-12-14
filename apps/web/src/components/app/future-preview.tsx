import type { LucideIcon } from "lucide-react";
import { SoonBadge } from "@/components/app/page";

/** Carte de fonctionnalité future : aperçu illustratif sans aucune donnée chiffrée. */
export function FuturePreview({
  icon: Icon,
  title,
  description,
  variant = "bars",
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  variant?: "bars" | "line" | "list" | "ring";
}) {
  return (
    <div className="flex flex-col rounded-2xl border bg-card p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-9 place-items-center rounded-lg bg-brand-50 text-brand-600">
          <Icon className="size-[18px]" />
        </span>
        <SoonBadge />
      </div>
      <h3 className="mt-4 text-[15px] font-bold">{title}</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{description}</p>
      <div className="relative mt-5 h-24 overflow-hidden rounded-xl border border-dashed bg-secondary/30 p-3" aria-hidden="true">
        {variant === "bars" && (
          <div className="flex h-full items-end gap-2">
            {[40, 65, 50, 80, 58, 72, 90].map((h, i) => (
              <div key={i} className="flex-1 rounded-t-md bg-brand-200/70" style={{ height: `${h}%` }} />
            ))}
          </div>
        )}
        {variant === "line" && (
          <svg viewBox="0 0 200 60" className="h-full w-full" preserveAspectRatio="none">
            <path d="M0 50 C30 45 40 30 70 32 S120 20 140 18 S180 8 200 6" fill="none" stroke="var(--brand-300)" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        )}
        {variant === "list" && (
          <div className="grid gap-2">
            {[85, 65, 45].map((w, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-brand-300" />
                <span className="h-2 rounded-full bg-brand-200/70" style={{ width: `${w}%` }} />
              </div>
            ))}
          </div>
        )}
        {variant === "ring" && (
          <div className="grid h-full place-items-center">
            <div className="size-16 rounded-full border-[6px] border-brand-200/70 border-t-brand-400/70" />
          </div>
        )}
        <span className="absolute right-2 bottom-1.5 text-[10.5px] font-semibold text-muted-foreground">Aperçu illustratif, aucune donnée</span>
      </div>
    </div>
  );
}
