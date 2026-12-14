import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, LayoutPanelLeft, LifeBuoy, Pause, Play, X } from "lucide-react";
import { SUGGESTION_KINDS } from "@swaycall/shared";
import type { AppState } from "@/lib/state";
import type { UiCommand } from "@/lib/messages";
import { KIND_STYLE, LogoMark, PinButton, Rich, cn } from "@/ui/components";

/**
 * Mode prompteur : une barre fine collée en haut de la réunion, au plus près de la caméra,
 * pour lire la suggestion du moment sans quitter son interlocuteur des yeux.
 * Volontairement minimale : statut, suggestion en grand, historique, épingler, aide, pause,
 * retour à la carte, fermer. Aucun son, aucun chronomètre.
 */
export function PrompterBar({
  state,
  send,
  toast,
  onDismissToast,
  theme,
}: {
  state: AppState;
  send: (cmd: UiCommand) => void;
  toast: string | null;
  onDismissToast: () => void;
  theme: "light" | "dark";
}) {
  const call = state.call;
  const live = call?.phase === "live";
  const isDemo = call?.transcription === "demo";
  const list = useMemo(() => (live ? state.suggestions : []), [live, state.suggestions]);

  // Historique : on suit la dernière suggestion, sauf si l'utilisateur relit une précédente.
  const [index, setIndex] = useState<number | null>(null);
  const lastCount = useRef(list.length);
  useEffect(() => {
    if (list.length < lastCount.current) setIndex(null);
    lastCount.current = list.length;
  }, [list.length]);
  const current = index == null ? list.length - 1 : Math.min(index, list.length - 1);
  const shown = list[current];
  const atLatest = current === list.length - 1;
  const newer = list.length - 1 - current;
  const go = (i: number) => setIndex(i >= list.length - 1 ? null : Math.max(0, i));

  const phase = call?.phase;
  const idle = phase === "starting" || phase === "ending" || phase === "ended" ? IDLE_TEXT[phase] : IDLE_TEXT.none;

  let status: { label: string; tone: "idle" | "live" | "demo" | "paused" };
  if (!live) status = { label: "SwayCall", tone: "idle" };
  else if (call.paused) status = { label: "En pause", tone: "paused" };
  else if (isDemo) status = { label: "Démo", tone: "demo" };
  else status = { label: "En écoute", tone: "live" };

  return (
    <div className={cn("sc-root fixed top-2.5 left-1/2 z-[2147483646] w-[min(860px,calc(100vw-24px))] -translate-x-1/2", theme === "dark" && "dark")}>
      <div className="sc-prompter flex items-center gap-4 rounded-[18px] py-3 pr-2.5 pl-4" role="region" aria-label="SwayCall, mode prompteur" aria-live="polite">
        <div className="flex w-[150px] shrink-0 items-center gap-2">
          <LogoMark size={18} />
          <span className="sc-prompter-status" data-tone={status.tone}>
            <span className={cn("size-1.5 rounded-full", (status.tone === "live" || status.tone === "demo") && "sc-pulse")} />
            {status.label}
          </span>
        </div>

        <div className="min-w-0 flex-1 text-center">
          {shown ? (
            <>
              <div className="flex items-center justify-center gap-1.5">
                {list.length > 1 && (
                  <button className="sc-prompter-btn !size-6" onClick={() => go(current - 1)} disabled={current === 0} aria-label="Suggestion précédente" title="Suggestion précédente">
                    <ChevronLeft className="size-3.5" />
                  </button>
                )}
                <span className="sc-prompter-kind text-[11.5px] font-bold tracking-[0.08em] uppercase" style={{ ["--kind" as string]: KIND_STYLE[shown.kind].color }}>
                  {SUGGESTION_KINDS[shown.kind].label}
                  {list.length > 1 && (
                    <span className="ml-1.5 font-semibold tracking-normal text-[var(--pr-muted)] normal-case tabular-nums">
                      {current + 1}/{list.length}
                    </span>
                  )}
                </span>
                {list.length > 1 && (
                  <button className="sc-prompter-btn !size-6" onClick={() => go(current + 1)} disabled={atLatest} aria-label="Suggestion suivante" title="Suggestion suivante">
                    <ChevronRight className="size-3.5" />
                  </button>
                )}
                <PinButton className="sc-prompter-btn !size-6" pinned={shown.pinned} onPin={(v) => send({ type: "pin", clientId: shown.clientId, pinned: v })} />
              </div>
              <div key={shown.clientId} className="sc-in">
                <p className="mt-0.5 text-[22px] leading-[1.25] font-extrabold tracking-tight">{shown.title}</p>
                {shown.body && (
                  <p className="mt-1 line-clamp-2 text-[16.5px] leading-snug text-[var(--pr-soft)]">
                    <Rich text={shown.body} />
                  </p>
                )}
              </div>
              {!atLatest && (
                <button className="mt-1.5 text-[12.5px] font-semibold text-[var(--pr-accent)] hover:underline" onClick={() => setIndex(null)}>
                  {newer} nouvelle{newer > 1 ? "s" : ""} suggestion{newer > 1 ? "s" : ""} · revenir à la dernière
                </button>
              )}
            </>
          ) : live ? (
            <div className="py-1">
              <p className="text-[18px] font-bold">{call.paused ? "Assistance en pause" : "Ton copilote écoute"}</p>
              <p className="text-[14px] text-[var(--pr-muted)]">
                {call.paused ? "Reprends quand tu veux, rien n'est transcrit pendant la pause." : "La prochaine suggestion s'affichera ici, en grand. Besoin d'une piste ? Clique sur Aide."}
              </p>
            </div>
          ) : (
            <div className="py-1">
              <p className="text-[18px] font-bold">{idle.title}</p>
              <p className="text-[14px] text-[var(--pr-muted)]">{idle.hint}</p>
            </div>
          )}
          {live && (call.error || (call.notice && !isDemo)) && (
            <p className={cn("mt-1.5 truncate text-[12.5px]", call.error ? "text-[var(--destructive)]" : "text-[var(--pr-muted)]")}>{call.error ?? call.notice}</p>
          )}
        </div>

        <div className="flex w-[150px] shrink-0 items-center justify-end gap-0.5">
          {live && (
            <>
              <button
                className="sc-prompter-help"
                onClick={() => send({ type: "help" })}
                disabled={call.paused || state.helpPending}
                title={call.paused ? "Reprends l'assistance pour demander de l'aide" : "Obtenir une suggestion maintenant"}
                aria-label="Demander de l'aide maintenant"
              >
                <LifeBuoy className={cn("size-3.5", state.helpPending && "animate-spin")} /> Aide
              </button>
              <button
                className="sc-prompter-btn"
                onClick={() => send({ type: "pause", paused: !call.paused })}
                title={call.paused ? "Reprendre l'assistance" : "Suspendre l'assistance"}
                aria-label={call.paused ? "Reprendre l'assistance" : "Suspendre l'assistance"}
              >
                {call.paused ? <Play className="size-4" /> : <Pause className="size-4" />}
              </button>
            </>
          )}
          <button className="sc-prompter-btn" onClick={() => send({ type: "overlay", view: "open" })} title="Revenir à la carte" aria-label="Revenir à la carte">
            <LayoutPanelLeft className="size-4" />
          </button>
          <button className="sc-prompter-btn" onClick={() => send({ type: "overlay", view: "hidden" })} title="Fermer le prompteur (Alt+Maj+H pour rouvrir)" aria-label="Fermer le prompteur">
            <X className="size-4" />
          </button>
        </div>
      </div>
      {toast && (
        <button className="sc-toast mx-auto mt-2 block max-w-[560px] rounded-xl px-3 py-2.5 text-left text-[12.5px] shadow-lg" onClick={onDismissToast}>
          {toast}
        </button>
      )}
    </div>
  );
}

/** Textes hors écoute : le démarrage d'un appel se fait toujours depuis la carte (consentement). */
const IDLE_TEXT: Record<"none" | "starting" | "ending" | "ended", { title: string; hint: string }> = {
  none: { title: "Prêt pour ton rendez-vous", hint: "Lance l'assistance depuis la carte SwayCall (Démarrage rapide), le prompteur prendra le relais." },
  starting: { title: "Démarrage du copilote…", hint: "Les suggestions s'afficheront ici, en grand." },
  ending: { title: "Enregistrement de l'appel…", hint: "Encore un instant." },
  ended: { title: "Appel terminé", hint: "Il est enregistré dans ton espace. Ouvre la carte pour le retrouver." },
};
