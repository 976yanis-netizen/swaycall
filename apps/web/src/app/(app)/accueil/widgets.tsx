import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Valeur + unité séparées, pour afficher un grand chiffre avec une unité plus discrète. */
export function splitDuration(seconds: number): { value: string; unit: string } {
  if (seconds <= 0) return { value: "0", unit: "min" };
  if (seconds < 60) return { value: String(seconds), unit: "s" };
  const m = Math.round(seconds / 60);
  if (m < 60) return { value: String(m), unit: "min" };
  const h = Math.floor(m / 60);
  return { value: `${h} h ${String(m % 60).padStart(2, "0")}`, unit: "" };
}

/** Clé de jour (AAAA-MM-JJ) à l'heure de Paris, pour regrouper les appels par jour. */
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
const weekdayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "narrow" });
export const dayKey = (d: Date) => dayKeyFmt.format(d);

/** Les 7 derniers jours (aujourd'hui inclus), du plus ancien au plus récent. */
export function lastSevenDays(now = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() - (6 - i) * 86_400_000);
    return { key: dayKey(d), label: weekdayFmt.format(d).toUpperCase() };
  });
}

type Tone = "dark" | "light";

export function KpiTile({
  icon: Icon,
  label,
  value,
  unit,
  badge,
  tone = "light",
  children,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
  badge?: string | null;
  tone?: Tone;
  children?: React.ReactNode;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "relative flex min-h-[168px] flex-col overflow-hidden rounded-2xl border p-4 shadow-xs",
        dark ? "border-brand-900 bg-brand-900 text-white" : "bg-card",
      )}
    >
      {dark && <span className="pointer-events-none absolute -top-16 -right-10 size-44 rounded-full bg-brand-500/35 blur-3xl" />}
      <div className="relative flex items-start justify-between gap-2">
        <span
          className={cn(
            "grid size-9 place-items-center rounded-xl border",
            dark ? "border-white/10 bg-white/10 text-brand-200" : "bg-brand-50 text-brand-700 border-brand-100",
          )}
        >
          <Icon className="size-[18px]" />
        </span>
        {badge && (
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap",
              dark ? "bg-brand-400/20 text-brand-200" : "bg-brand-100 text-brand-800",
            )}
          >
            {badge}
          </span>
        )}
      </div>
      <div className="relative mt-4 flex items-baseline gap-1.5">
        <span className="text-[30px] leading-none font-extrabold tracking-[-0.04em] tabular-nums">{value}</span>
        {unit && <span className={cn("text-[15px] font-bold", dark ? "text-brand-200" : "text-muted-foreground")}>{unit}</span>}
      </div>
      <p className={cn("relative mt-1.5 text-[13px] font-medium", dark ? "text-white/65" : "text-muted-foreground")}>{label}</p>
      {children && <div className="relative mt-auto pt-3">{children}</div>}
    </div>
  );
}

/** Mini histogramme des 7 derniers jours (données réelles). Le jour courant est mis en avant. */
export function MiniBars({ days, values, tone = "light" }: { days: { key: string; label: string }[]; values: number[]; tone?: Tone }) {
  const max = Math.max(...values, 1);
  const dark = tone === "dark";
  return (
    <div className="flex items-end gap-1.5" aria-hidden>
      {days.map((d, i) => {
        const v = values[i] ?? 0;
        const today = i === days.length - 1;
        return (
          <div key={d.key} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-8 w-full items-end">
              <div
                className={cn(
                  "w-full rounded-[4px]",
                  v === 0
                    ? dark
                      ? "bg-white/10"
                      : "bg-secondary"
                    : today
                      ? dark
                        ? "bg-brand-300"
                        : "bg-brand-500"
                      : dark
                        ? "bg-brand-500/70"
                        : "bg-brand-200",
                )}
                style={{ height: `${v === 0 ? 12 : Math.max(22, (v / max) * 100)}%` }}
              />
            </div>
            <span className={cn("text-[10px] font-semibold", dark ? "text-white/45" : "text-muted-foreground/80", today && (dark ? "text-brand-200" : "text-brand-700"))}>
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Meter({ ratio, caption }: { ratio: number; caption: string }) {
  return (
    <div>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.round(ratio * 100)}%` }} />
      </div>
      <p className="mt-1.5 text-[11.5px] font-medium text-muted-foreground">{caption}</p>
    </div>
  );
}

export function Chip({
  icon: Icon,
  children,
  tone = "muted",
  className,
}: {
  icon?: LucideIcon;
  children: React.ReactNode;
  tone?: "muted" | "brand" | "outline";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 truncate rounded-full px-2 py-0.5 text-[11.5px] font-semibold",
        tone === "muted" && "bg-secondary text-muted-foreground",
        tone === "brand" && "bg-brand-50 text-brand-700",
        tone === "outline" && "border border-dashed text-muted-foreground",
        className,
      )}
    >
      {Icon && <Icon className="size-3 shrink-0" />}
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Couleur de la barre verticale selon le type de rendez-vous (tokens uniquement). */
export const MEETING_TYPE_BAR: Record<string, string> = {
  discovery: "bg-brand-400",
  demo: "bg-[var(--accent-cyan)]",
  closing: "bg-brand-800",
  negotiation: "bg-warning",
  follow_up: "bg-brand-200",
  other: "bg-muted-foreground/40",
};
