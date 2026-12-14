import type { ReactNode } from "react";
import { SUGGESTION_KINDS, type SuggestionKind } from "@swaycall/shared";
import { CircleHelp, Lightbulb, MessageSquareQuote, ShieldAlert, Sparkles, Target, ThumbsDown, ThumbsUp } from "lucide-react";

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Orb({ size = 32, state = "ready" }: { size?: number; state?: "idle" | "ready" | "live" }) {
  return <span className="sc-orb" data-state={state} style={{ width: size, height: size, ["--orb-blur" as string]: `${Math.max(2, size / 10)}px` }} aria-hidden="true" />;
}

export function LogoMark({ size = 20, tone = "light" }: { size?: number; tone?: "light" | "dark" }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <path d="M27 6h29L42.5 30H13.5Z" fill={tone === "dark" ? "#fff" : "var(--foreground)"} />
      <path d="M21.5 34h29L37 58H8Z" fill="var(--brand-500)" />
    </svg>
  );
}

export const KIND_STYLE: Record<SuggestionKind, { color: string; icon: typeof Sparkles }> = {
  reply: { color: "var(--sg-reply)", icon: MessageSquareQuote },
  objection: { color: "var(--sg-objection)", icon: ShieldAlert },
  question: { color: "var(--sg-question)", icon: CircleHelp },
  key_info: { color: "var(--sg-key-info)", icon: Lightbulb },
  buying_signal: { color: "var(--sg-buying-signal)", icon: Target },
  opportunity: { color: "var(--sg-opportunity)", icon: Sparkles },
};

export function SuggestionCard({
  kind,
  title,
  body,
  fresh,
  feedback,
  onFeedback,
  compact,
}: {
  kind: SuggestionKind;
  title: string;
  body: string;
  fresh?: boolean;
  feedback?: "useful" | "not_useful";
  onFeedback?: (v: "useful" | "not_useful") => void;
  compact?: boolean;
}) {
  const s = KIND_STYLE[kind];
  const Icon = s.icon;
  return (
    <article
      className={cn("sc-in relative overflow-hidden rounded-2xl border bg-white p-3.5 shadow-sm", fresh && "ring-2")}
      style={{ ["--tw-ring-color" as string]: `color-mix(in oklab, ${s.color} 30%, transparent)` }}
    >
      <span className="pointer-events-none absolute inset-y-0 left-0 w-1" style={{ background: s.color }} />
      <div className="flex items-center gap-1.5 text-[11.5px] font-bold tracking-wide uppercase" style={{ color: s.color }}>
        <Icon className="size-3.5" /> {SUGGESTION_KINDS[kind].label}
      </div>
      <h3 className="mt-1.5 text-[14px] leading-snug font-bold">{title}</h3>
      {!compact && <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--secondary-foreground)]">{body}</p>}
      {onFeedback && !compact && (
        <div className="mt-2.5 flex items-center gap-1">
          <button
            className={cn("sc-icon-btn", feedback === "useful" && "!bg-[var(--brand-50)] !text-[var(--brand-700)]")}
            onClick={() => onFeedback("useful")}
            aria-label="Suggestion utile"
            title="Utile"
          >
            <ThumbsUp className="size-3.5" />
          </button>
          <button
            className={cn("sc-icon-btn", feedback === "not_useful" && "!bg-[var(--secondary)] !text-[var(--foreground)]")}
            onClick={() => onFeedback("not_useful")}
            aria-label="Suggestion pas utile"
            title="Pas utile"
          >
            <ThumbsDown className="size-3.5" />
          </button>
        </div>
      )}
    </article>
  );
}

export function Pill({ children, tone = "muted", pulse }: { children: ReactNode; tone?: "muted" | "brand" | "warn" | "danger"; pulse?: boolean }) {
  const tones = {
    muted: "bg-[var(--secondary)] text-[var(--muted-foreground)]",
    brand: "bg-[var(--brand-50)] text-[var(--brand-700)]",
    warn: "bg-[#fff6e5] text-[#9a5b00]",
    danger: "bg-[#fdecee] text-[var(--destructive)]",
  } as const;
  const dot = { muted: "#9aa7a1", brand: "var(--brand-500)", warn: "#d99100", danger: "var(--destructive)" }[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold", tones[tone])}>
      <span className={cn("size-1.5 rounded-full", pulse && "sc-pulse")} style={{ background: dot }} />
      {children}
    </span>
  );
}
