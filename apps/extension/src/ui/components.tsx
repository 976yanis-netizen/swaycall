import { useEffect, useState, type ReactNode } from "react";
import { LOGO_VIEWBOX, MARK_BOTTOM, MARK_TOP, MARK_VIEWBOX, SUGGESTION_KINDS, WORDMARK, emphasisParts, type SuggestionKind } from "@swaycall/shared";
import { CircleHelp, Lightbulb, MessageSquareQuote, Moon, Pin, PinOff, Sun, ShieldAlert, Sparkles, Target, ThumbsDown, ThumbsUp } from "lucide-react";

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Orb({ size = 32, state = "ready" }: { size?: number; state?: "idle" | "ready" | "live" }) {
  return <span className="sc-orb" data-state={state} style={{ width: size, height: size, ["--orb-blur" as string]: `${Math.max(2, size / 10)}px` }} aria-hidden="true" />;
}

/** Symbole officiel SwayCall (tracés partagés dans @swaycall/shared). `dark` : bulle blanche. */
export function LogoMark({ size = 20, tone = "light" }: { size?: number; tone?: "light" | "dark" }) {
  return (
    <svg viewBox={MARK_VIEWBOX} width={size} height={size} aria-hidden="true" className="shrink-0">
      <path fillRule="evenodd" fill={tone === "dark" ? "#fff" : "var(--foreground)"} transform={MARK_TOP.transform} d={MARK_TOP.d} />
      <path fillRule="evenodd" fill="var(--brand-500)" transform={MARK_BOTTOM.transform} d={MARK_BOTTOM.d} />
    </svg>
  );
}

/** Logo complet officiel (symbole + mot) ; `height` en px, la largeur suit. Suit le thème via --foreground. */
export function Logo({ height = 20 }: { height?: number }) {
  return (
    <svg role="img" aria-label="SwayCall" viewBox={LOGO_VIEWBOX} height={height} width={(height * 1684) / 293} className="shrink-0">
      <path fillRule="evenodd" fill="var(--foreground)" transform={MARK_TOP.transform} d={MARK_TOP.d} />
      <path fillRule="evenodd" fill="var(--brand-500)" transform={MARK_BOTTOM.transform} d={MARK_BOTTOM.d} />
      <path fillRule="evenodd" fill="var(--foreground)" transform={WORDMARK.transform} d={WORDMARK.d} />
    </svg>
  );
}

/** Texte de suggestion : les mots entre **…** sont mis en gras (jamais de HTML interprété). */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {emphasisParts(text).map((p, i) =>
        p.bold ? (
          <strong key={i} className="sc-key text-[var(--sc-strong,var(--foreground))]">
            {p.text}
          </strong>
        ) : (
          p.text
        ),
      )}
    </>
  );
}

/**
 * Lecture guidée : les mots apparaissent l'un après l'autre, au rythme d'une lecture rapide,
 * pour que l'œil suive la phrase naturellement (désactivé si l'utilisateur réduit les animations).
 */
export function RevealText({ text, stepMs = 45 }: { text: string; stepMs?: number }) {
  let i = 0;
  const words = (t: string, key: string) =>
    t.split(/(\s+)/).map((w, wi) =>
      !w ? null : /^\s+$/.test(w) ? (
        w
      ) : (
        <span key={`${key}-${wi}`} className="sc-word" style={{ animationDelay: `${Math.min(i++ * stepMs, 1400)}ms` }}>
          {w}
        </span>
      ),
    );
  // Un groupe en gras reste d'un seul tenant pour que le surlignage soit continu.
  return (
    <>
      {emphasisParts(text).map((p, pi) =>
        p.bold ? (
          <strong key={pi} className="sc-key">
            {words(p.text, String(pi))}
          </strong>
        ) : (
          words(p.text, String(pi))
        ),
      )}
    </>
  );
}

export function PinButton({ pinned, onPin, className }: { pinned?: boolean; onPin: (v: boolean) => void; className?: string }) {
  return (
    <button
      className={cn(className ?? "sc-icon-btn", pinned && "!text-[var(--brand-600)]")}
      onClick={() => onPin(!pinned)}
      aria-pressed={pinned}
      aria-label={pinned ? "Désépingler" : "Épingler"}
      title={pinned ? "Désépingler" : "Épingler cette information"}
    >
      {pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
    </button>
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
  pinned,
  onPin,
  compact,
  say,
}: {
  kind: SuggestionKind;
  title: string;
  body: string;
  say?: string;
  fresh?: boolean;
  feedback?: "useful" | "not_useful";
  onFeedback?: (v: "useful" | "not_useful") => void;
  pinned?: boolean;
  onPin?: (v: boolean) => void;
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
        {onPin && (
          <span className="ml-auto -my-1 -mr-1.5">
            <PinButton pinned={pinned} onPin={onPin} />
          </span>
        )}
      </div>
      <h3 className="mt-1.5 text-[14px] leading-snug font-bold">{title}</h3>
      {say && (
        <p className="sc-say mt-1.5 text-[14.5px] leading-snug font-semibold">
          <Rich text={say} />
        </p>
      )}
      {(!compact || pinned) && (
        <p className={cn("mt-1 leading-relaxed text-[var(--secondary-foreground)]", compact ? "text-[12.5px]" : "text-[13.5px]")}>
          <Rich text={body} />
        </p>
      )}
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

export function ThemeButton({ theme, onToggle, className }: { theme: "light" | "dark"; onToggle: () => void; className?: string }) {
  const dark = theme === "dark";
  return (
    <button className={className ?? "sc-icon-btn"} onClick={onToggle} title={dark ? "Passer en mode clair" : "Passer en mode sombre"} aria-label={dark ? "Passer en mode clair" : "Passer en mode sombre"}>
      {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
    </button>
  );
}

/** Repère encore récent (12 s) : se masque tout seul ensuite. */
export function useFreshCue(cue: { id: string; label: string; at: number } | null | undefined, ttlMs = 12_000) {
  const [, tick] = useState(0);
  const left = cue ? cue.at + ttlMs - Date.now() : 0;
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => tick((n) => n + 1), left + 50);
    return () => clearTimeout(t);
  }, [cue?.at, left > 0]);
  return cue && left > 0 ? cue : null;
}

/**
 * Repère instantané : un mot-clé reconnu dans ce que dit le prospect (prix, hésitation…),
 * affiché avant la suggestion complète. Ce n'est pas une analyse, d'où le libellé « Repère ».
 */
export function CueBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cn("sc-cue", className)} title="Mot-clé repéré dans ce que dit ton interlocuteur. La suggestion complète suit.">
      <span className="sc-cue-dot" />
      Repère : {label}
    </span>
  );
}
