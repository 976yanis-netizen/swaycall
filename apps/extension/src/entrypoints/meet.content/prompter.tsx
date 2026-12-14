import { LayoutPanelLeft, Pause, Play, X } from "lucide-react";
import { SUGGESTION_KINDS } from "@swaycall/shared";
import type { AppState } from "@/lib/state";
import type { UiCommand } from "@/lib/messages";
import { KIND_STYLE, LogoMark, cn } from "@/ui/components";

/**
 * Mode prompteur : une barre fine collée en haut de la réunion, au plus près de la caméra,
 * pour lire la suggestion du moment sans quitter son interlocuteur des yeux.
 * Volontairement minimale : statut, suggestion en grand, pause, retour à la carte, fermer.
 */
export function PrompterBar({
  state,
  send,
  toast,
  onDismissToast,
}: {
  state: AppState;
  send: (cmd: UiCommand) => void;
  toast: string | null;
  onDismissToast: () => void;
}) {
  const call = state.call;
  const live = call?.phase === "live";
  const isDemo = call?.transcription === "demo";
  const latest = live ? state.suggestions.at(-1) : undefined;
  const toCard = () => send({ type: "overlay", view: "open" });
  const phase = call?.phase;
  const idle = phase === "starting" || phase === "ending" || phase === "ended" ? IDLE_TEXT[phase] : IDLE_TEXT.none;

  let status: { label: string; tone: "idle" | "live" | "demo" | "paused" };
  if (!live) status = { label: "SwayCall", tone: "idle" };
  else if (call.paused) status = { label: "En pause", tone: "paused" };
  else if (isDemo) status = { label: "Démo", tone: "demo" };
  else status = { label: "En écoute", tone: "live" };

  return (
    <div className="sc-root fixed top-2.5 left-1/2 z-[2147483646] w-[min(820px,calc(100vw-24px))] -translate-x-1/2">
      <div
        className="sc-prompter flex items-center gap-4 rounded-[18px] py-3 pr-2.5 pl-4 text-white"
        role="region"
        aria-label="SwayCall, mode prompteur"
        aria-live="polite"
      >
        <div className="flex w-[132px] shrink-0 items-center gap-2">
          <LogoMark size={18} tone="dark" />
          <span className="sc-prompter-status" data-tone={status.tone}>
            <span className={cn("size-1.5 rounded-full", (status.tone === "live" || status.tone === "demo") && "sc-pulse")} />
            {status.label}
          </span>
        </div>

        <div className="min-w-0 flex-1 text-center">
          {latest ? (
            <div key={latest.clientId} className="sc-in">
              <div className="text-[11.5px] font-bold tracking-[0.08em] uppercase" style={{ color: `color-mix(in oklab, ${KIND_STYLE[latest.kind].color} 55%, white)` }}>
                {SUGGESTION_KINDS[latest.kind].label}
              </div>
              <p className="mt-0.5 text-[22px] leading-[1.25] font-extrabold tracking-tight">{latest.title}</p>
              {latest.body && <p className="mt-1 line-clamp-2 text-[16.5px] leading-snug text-white/75">{latest.body}</p>}
            </div>
          ) : live ? (
            <div className="py-1">
              <p className="text-[18px] font-bold">{call.paused ? "Assistance en pause" : "Ton copilote écoute"}</p>
              <p className="text-[14px] text-white/60">
                {call.paused ? "Reprends quand tu veux, rien n'est transcrit pendant la pause." : "La prochaine suggestion s'affichera ici, en grand."}
              </p>
            </div>
          ) : (
            <div className="py-1">
              <p className="text-[18px] font-bold">{idle.title}</p>
              <p className="text-[14px] text-white/60">{idle.hint}</p>
            </div>
          )}
          {live && (call.error || (call.notice && !isDemo)) && (
            <p className={cn("mt-1.5 truncate text-[12.5px]", call.error ? "text-[#ff9aa6]" : "text-white/55")}>{call.error ?? call.notice}</p>
          )}
        </div>

        <div className="flex w-[132px] shrink-0 items-center justify-end gap-0.5">
          {live && (
            <button
              className="sc-prompter-btn"
              onClick={() => send({ type: "pause", paused: !call.paused })}
              title={call.paused ? "Reprendre l'assistance" : "Suspendre l'assistance"}
              aria-label={call.paused ? "Reprendre l'assistance" : "Suspendre l'assistance"}
            >
              {call.paused ? <Play className="size-4" /> : <Pause className="size-4" />}
            </button>
          )}
          <button className="sc-prompter-btn" onClick={toCard} title="Revenir à la carte" aria-label="Revenir à la carte">
            <LayoutPanelLeft className="size-4" />
          </button>
          <button className="sc-prompter-btn" onClick={() => send({ type: "overlay", view: "hidden" })} title="Fermer le prompteur" aria-label="Fermer le prompteur">
            <X className="size-4" />
          </button>
        </div>
      </div>
      {toast && (
        <button className="mx-auto mt-2 block max-w-[560px] rounded-xl bg-[var(--foreground)] px-3 py-2.5 text-left text-[12.5px] text-white shadow-lg" onClick={onDismissToast}>
          {toast}
        </button>
      )}
    </div>
  );
}

/** Textes hors écoute : le démarrage d'un appel se fait toujours depuis la carte (consentement). */
const IDLE_TEXT: Record<"none" | "starting" | "ending" | "ended", { title: string; hint: string }> = {
  none: { title: "Prêt pour ton rendez-vous", hint: "Lance l'assistance depuis la carte SwayCall, le prompteur prendra le relais." },
  starting: { title: "Démarrage du copilote…", hint: "Les suggestions s'afficheront ici, en grand." },
  ending: { title: "Enregistrement de l'appel…", hint: "Encore un instant." },
  ended: { title: "Appel terminé", hint: "Il est enregistré dans ton espace. Ouvre la carte pour le retrouver." },
};
