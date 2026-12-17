import { useEffect, useState } from "react";
import { LOGO_VIEWBOX, MARK_BOTTOM, MARK_TOP, MARK_VIEWBOX, WORDMARK, emphasisParts, type SuggestionKind } from "@swaycall/shared";
import { CircleHelp, Lightbulb, MessageSquareQuote, Pin, PinOff, ShieldAlert, Sparkles, Target } from "lucide-react";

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

export function PinButton({ pinned, onPin, className, tipAlign = "end" }: { pinned?: boolean; onPin: (v: boolean) => void; className?: string; tipAlign?: "start" | "center" | "end" }) {
  return (
    <button
      className={cn(className ?? "sc-icon-btn", pinned && "!text-[var(--brand-600)]")}
      onClick={() => onPin(!pinned)}
      aria-pressed={pinned}
      aria-label={pinned ? "Désépingler" : "Épingler"}
      data-tip={pinned ? "Désépingler" : "Épingler pour la garder sous la main"}
      data-tip-align={tipAlign}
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
