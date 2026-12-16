import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, LayoutPanelLeft, LifeBuoy, Pause, Play, X } from "lucide-react";
import { SUGGESTION_KINDS } from "@swaycall/shared";
import type { AppState } from "@/lib/state";
import type { UiCommand } from "@/lib/messages";
import { CueBadge, KIND_STYLE, LogoMark, PinButton, RevealText, Rich, cn, useFreshCue } from "@/ui/components";

/**
 * Mode prompteur : une barre compacte en haut de la réunion, au plus près de la caméra, et juste
 * en dessous la réplique à dire, écrite comme on la prononce. Les mots apparaissent au rythme de
 * la lecture ; le « pourquoi » et les propos du prospect restent repliés dans « Détails ».
 * Aucun son, aucun chronomètre.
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
  const [open, setOpen] = useState(true);
  const [details, setDetails] = useState(false);
  const lastCount = useRef(list.length);
  useEffect(() => {
    if (list.length < lastCount.current) setIndex(null);
    // Nouvelle suggestion : la réplique se déplie d'elle-même.
    if (list.length > lastCount.current) setOpen(true);
    lastCount.current = list.length;
  }, [list.length]);
  const current = index == null ? list.length - 1 : Math.min(index, list.length - 1);
  const shown = list[current];
  useEffect(() => setDetails(false), [shown?.clientId]);
  const atLatest = current === list.length - 1;
  const newer = list.length - 1 - current;
  const go = (i: number) => setIndex(i >= list.length - 1 ? null : Math.max(0, i));

  const cue = useFreshCue(live && !call.paused ? state.cue : null);
  let status: { label: string; tone: "idle" | "live" | "demo" | "paused" };
  if (!live) status = { label: call?.phase === "ended" ? "Appel terminé" : "Prêt", tone: "idle" };
  else if (call.paused) status = { label: "En pause", tone: "paused" };
  else if (isDemo) status = { label: "Démo", tone: "demo" };
  else status = { label: "En écoute", tone: "live" };

  const hint = !live
    ? call?.phase === "starting"
      ? "Démarrage…"
      : call?.phase === "ending"
        ? "Enregistrement…"
        : null
    : call.paused
      ? "Rien n'est transcrit pendant la pause"
      : !shown
        ? "Ton copilote écoute…"
        : null;

  return (
    <div className={cn("sc-root fixed top-2.5 left-1/2 z-[2147483646] flex w-[min(660px,calc(100vw-24px))] -translate-x-1/2 flex-col items-center gap-2", theme === "dark" && "dark")}>
      {/* Barre de commande */}
      <div className="sc-pbar" role="toolbar" aria-label="SwayCall, mode prompteur">
        <span className="grid size-7 place-items-center">
          <LogoMark size={17} />
        </span>
        <span className="sc-prompter-status" data-tone={status.tone}>
          <span className={cn("size-1.5 rounded-full", (status.tone === "live" || status.tone === "demo") && "sc-pulse")} />
          {status.label}
        </span>
        {cue ? <CueBadge label={cue.label} /> : hint && <span className="px-1 text-[12.5px] whitespace-nowrap text-[var(--pr-muted)]">{hint}</span>}
        {!live && call?.phase !== "starting" && call?.phase !== "ending" && (
          <button className="sc-prompter-help" onClick={() => send({ type: "overlay", view: "open" })} title="Ouvre la carte pour démarrer (Démarrage rapide)">
            {call?.phase === "ended" ? "Voir l'appel" : "Démarrer"}
          </button>
        )}
        {list.length > 1 && (
          <span className="flex items-center">
            <span className="sc-pbar-sep" />
            <button className="sc-prompter-btn !w-7" onClick={() => go(current - 1)} disabled={current === 0} aria-label="Suggestion précédente" title="Suggestion précédente">
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-[34px] text-center text-[12px] font-semibold text-[var(--pr-muted)] tabular-nums">
              {current + 1}/{list.length}
            </span>
            <button className="sc-prompter-btn !w-7" onClick={() => go(current + 1)} disabled={atLatest} aria-label="Suggestion suivante" title="Suggestion suivante">
              <ChevronRight className="size-4" />
            </button>
          </span>
        )}
        {live && (
          <>
            <span className="sc-pbar-sep" />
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
        <span className="sc-pbar-sep" />
        {shown && (
          <button className="sc-prompter-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Replier la réplique" : "Afficher la réplique"} title={open ? "Replier" : "Afficher la réplique"}>
            {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </button>
        )}
        <button className="sc-prompter-btn" onClick={() => send({ type: "useOverlay", view: "open" })} title="Revenir à la carte" aria-label="Revenir à la carte">
          <LayoutPanelLeft className="size-4" />
        </button>
        <button className="sc-prompter-btn" onClick={() => send({ type: "overlay", view: "hidden" })} title="Fermer le prompteur (Alt+Maj+H pour rouvrir)" aria-label="Fermer le prompteur">
          <X className="size-4" />
        </button>
      </div>

      {/* Réplique */}
      {shown && open && (
        <article key={shown.clientId} className="sc-pcard sc-drop" aria-live="polite">
          <header className="flex items-center gap-2">
            <span className="size-2 shrink-0 rounded-full" style={{ background: KIND_STYLE[shown.kind].color }} />
            <span className="sc-prompter-kind text-[12px] font-bold" style={{ ["--kind" as string]: KIND_STYLE[shown.kind].color }}>
              {shown.say ? "À dire" : SUGGESTION_KINDS[shown.kind].label}
            </span>
            <span className="truncate text-[12.5px] text-[var(--pr-muted)]">· {shown.title}</span>
            <span className="ml-auto">
              <PinButton className="sc-prompter-btn !size-7" pinned={shown.pinned} onPin={(v) => send({ type: "pin", clientId: shown.clientId, pinned: v })} />
            </span>
          </header>

          {shown.say ? (
            <p className="sc-pquote">
              <span className="sc-qmark" aria-hidden="true">
                «
              </span>
              <RevealText text={shown.say} />
              <span className="sc-qmark" aria-hidden="true">
                »
              </span>
            </p>
          ) : (
            <p className="sc-pquote !font-semibold">
              <RevealText text={shown.body} />
            </p>
          )}

          {(shown.say || shown.triggerText) && (
            <div className="mt-2">
              <button className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--pr-muted)] hover:text-[var(--pr-fg)]" onClick={() => setDetails((d) => !d)} aria-expanded={details}>
                Détails <ChevronDown className={cn("size-3.5 transition-transform", details && "rotate-180")} />
              </button>
              {details && (
                <div className="sc-in mt-1.5 grid gap-1.5 text-[13.5px] leading-relaxed text-[var(--pr-soft)]">
                  {shown.say && (
                    <p>
                      <span className="font-semibold text-[var(--pr-fg)]">Pourquoi : </span>
                      <Rich text={shown.body} />
                    </p>
                  )}
                  {shown.triggerText && (
                    <p>
                      <span className="font-semibold text-[var(--pr-fg)]">Ton prospect : </span>« {shown.triggerText} »
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {!atLatest && (
            <button className="mt-2 text-[12.5px] font-semibold text-[var(--pr-accent)] hover:underline" onClick={() => setIndex(null)}>
              {newer} nouvelle{newer > 1 ? "s" : ""} suggestion{newer > 1 ? "s" : ""} · revenir à la dernière
            </button>
          )}
          {live && call.error && <p className="mt-2 text-[12.5px] text-[var(--destructive)]">{call.error}</p>}
        </article>
      )}
      {live && !shown && call.error && <p className="sc-pcard !py-2.5 text-[12.5px] text-[var(--destructive)]">{call.error}</p>}

      {toast && (
        <button className="sc-toast block max-w-[560px] rounded-xl px-3 py-2.5 text-left text-[12.5px] shadow-lg" onClick={onDismissToast}>
          {toast}
        </button>
      )}
    </div>
  );
}
