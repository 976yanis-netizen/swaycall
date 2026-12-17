import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ExternalLink, LifeBuoy, Play, X } from "lucide-react";
import { SUGGESTION_KINDS } from "@swaycall/shared";
import type { AppState } from "@/lib/state";
import type { UiCommand } from "@/lib/messages";
import { CueBadge, KIND_STYLE, LogoMark, PinButton, RevealText, Rich, cn, useFreshCue } from "@/ui/components";
import { CopilotMenu } from "@/ui/copilot-menu";
import { StatusIndicator, copilotStatus } from "@/ui/status";
import type { Prefs } from "@/ui/use-prefs";
import type { Theme } from "@/ui/use-theme";

/** La suggestion se replie d'elle-même au bout d'une minute (préférence « Repli automatique »). */
const AUTO_COLLAPSE_MS = 60_000;

/**
 * Prompteur : une barre compacte en haut de la réunion et, juste en dessous, la réplique à dire.
 * La barre ne porte que l'essentiel (logo, état, navigation, Aide, menu) ; tout le reste est dans
 * le menu à trois points. Quand rien n'est utile, il ne reste que la barre.
 * Aucun son, aucun chronomètre.
 */
export function PrompterBar({
  state,
  send,
  toast,
  onDismissToast,
  theme,
  setTheme,
  prefs,
  updatePrefs,
}: {
  state: AppState;
  send: (cmd: UiCommand) => void;
  toast: string | null;
  onDismissToast: () => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  prefs: Prefs;
  updatePrefs: (p: Partial<Prefs>) => void;
}) {
  const call = state.call;
  const phase = call?.phase;
  const live = call?.phase === "live";
  const paused = Boolean(call?.paused);
  const list = useMemo(() => (live ? state.suggestions : []), [live, state.suggestions]);
  const status = copilotStatus(state);
  // Discret : la barre seule. En mode complet (panneau ouvert), la réplique reste affichée.
  const discreet = state.ui.display === "discreet" && !state.ui.sidePanelOpen;

  // Historique : on suit la dernière suggestion, sauf si l'utilisateur relit une précédente.
  const [index, setIndex] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [peek, setPeek] = useState(false);
  const [why, setWhy] = useState(false);
  const [hover, setHover] = useState(false);
  const [seenId, setSeenId] = useState<string | null>(null);
  const [dismissedIssue, setDismissedIssue] = useState<string | null>(null);
  const wantPeek = useRef(false);
  const lastCount = useRef(list.length);
  useEffect(() => {
    if (list.length < lastCount.current) setIndex(null);
    if (list.length > lastCount.current) {
      // Nouvelle suggestion : elle s'affiche en mode prompteur, s'annonce seulement en mode discret
      // (sauf si elle répond à un clic sur « Aide »).
      setIndex(null);
      setCollapsed(false);
      setPeek(wantPeek.current);
      wantPeek.current = false;
    }
    lastCount.current = list.length;
  }, [list.length]);
  const current = index == null ? list.length - 1 : Math.min(index, list.length - 1);
  const shown = list[current];
  const latest = list.at(-1);
  useEffect(() => setWhy(false), [shown?.clientId]);
  const atLatest = current === list.length - 1;
  const newer = list.length - 1 - current;
  const go = (i: number) => setIndex(i >= list.length - 1 ? null : Math.max(0, i));

  const cardVisible = Boolean(live && shown && (discreet ? peek : !collapsed));
  useEffect(() => {
    if (cardVisible && latest && current === list.length - 1) setSeenId(latest.clientId);
  }, [cardVisible, latest?.clientId, current, list.length]);

  // Repli automatique : jamais pendant que l'utilisateur lit (survol, détails ouverts, historique).
  useEffect(() => {
    if (!prefs.autoCollapse || !cardVisible || hover || why || !atLatest) return;
    const t = setTimeout(() => (discreet ? setPeek(false) : setCollapsed(true)), AUTO_COLLAPSE_MS);
    return () => clearTimeout(t);
  }, [prefs.autoCollapse, cardVisible, hover, why, atLatest, discreet, shown?.clientId]);

  const hide = () => (discreet ? setPeek(false) : setCollapsed(true));
  const reveal = () => {
    setIndex(null);
    if (discreet) setPeek(true);
    else setCollapsed(false);
  };
  const askHelp = () => {
    wantPeek.current = true;
    send({ type: "help" });
  };

  const cue = useFreshCue(live && !paused ? state.cue : null);
  const issueText =
    live && status && (status.tone === "error" || status.action) ? (status.tone === "error" ? (call?.error ?? status.tip) : status.tip) : null;
  const showIssue = issueText && dismissedIssue !== issueText;

  const onBarKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest(".sc-menu")) return;
    if (e.key === "ArrowLeft" && cardVisible && current > 0) go(current - 1);
    if (e.key === "ArrowRight" && cardVisible && !atLatest) go(current + 1);
  };

  const anchor =
    prefs.position === "left" ? "left-4 items-start" : prefs.position === "right" ? "right-4 items-end" : "left-1/2 -translate-x-1/2 items-center";

  return (
    <div
      className={cn("sc-root pointer-events-none fixed top-2.5 z-[2147483646] flex w-[min(680px,calc(100vw-24px))] flex-col gap-2", anchor, theme === "dark" && "dark")}
    >
      {/* Barre */}
      <div className="sc-pbar sc-float pointer-events-auto" role="toolbar" aria-label="SwayCall" onKeyDown={onBarKey}>
        <span className="sc-pbar-logo" aria-hidden="true">
          <LogoMark size={17} />
        </span>
        {status ? (
          <StatusIndicator status={status} tipAlign="start" />
        ) : (
          <span className="sc-status" data-tone="idle">
            <span className="sc-status-dot" aria-hidden="true" />
            Prêt
          </span>
        )}

        {/* Une suggestion pas encore vue passe avant le repère (mot-clé) qui l'a précédée. */}
        {live && cue && !cardVisible && !(latest && latest.clientId !== seenId) && <CueBadge label={cue.label} className="mx-1" />}
        {live && latest && !cardVisible && (!cue || latest.clientId !== seenId) && (
          <button
            className="sc-chip mx-1"
            style={{ ["--kind" as string]: KIND_STYLE[latest.kind].color }}
            data-new={latest.clientId !== seenId}
            onClick={reveal}
            data-tip={latest.clientId !== seenId ? `Nouvelle suggestion : ${latest.title}` : `Revoir : ${latest.title}`}
            aria-label={latest.clientId !== seenId ? `Nouvelle suggestion : ${latest.title}. Afficher` : `Afficher la suggestion : ${latest.title}`}
          >
            <span className="sc-chip-dot" aria-hidden="true" />
            <span className="truncate">{SUGGESTION_KINDS[latest.kind].short}</span>
          </button>
        )}

        {live && cardVisible && list.length > 1 && (
          <span className="sc-nav">
            <button className="sc-pbtn !w-7" onClick={() => go(current - 1)} disabled={current === 0} aria-label="Suggestion précédente" data-tip="Précédente">
              <ChevronLeft className="size-4" />
            </button>
            <span className="sc-nav-count" aria-live="off">
              {current + 1}/{list.length}
            </span>
            <button className="sc-pbtn !w-7" onClick={() => go(current + 1)} disabled={atLatest} aria-label="Suggestion suivante" data-tip="Suivante">
              <ChevronRight className="size-4" />
            </button>
          </span>
        )}

        {live && <span className="sc-pbar-sep" />}
        {live &&
          (paused ? (
            <button className="sc-paction" onClick={() => send({ type: "pause", paused: false })} data-tip="Reprendre l'écoute et les suggestions">
              <Play className="size-3.5" /> Reprendre
            </button>
          ) : (
            <button
              className="sc-paction"
              onClick={askHelp}
              disabled={state.helpPending}
              data-busy={state.helpPending}
              data-tip="Obtenir une suggestion maintenant"
              aria-label="Aide : obtenir une suggestion maintenant"
            >
              <LifeBuoy className={cn("size-3.5", state.helpPending && "animate-spin")} /> Aide
            </button>
          ))}

        {phase === "ended" && (
          <>
            <button className="sc-paction ml-1" onClick={() => send({ type: "openApp", path: `/appels/${call!.id}` })} data-tip="Transcription et suggestions dans ton espace">
              Voir l&apos;appel <ExternalLink className="size-3.5" />
            </button>
            <button className="sc-pbtn" onClick={() => send({ type: "overlay", view: "minimized" })} aria-label="Fermer" data-tip="Fermer" data-tip-align="end">
              <X className="size-4" />
            </button>
          </>
        )}
        {!call || phase === "error" ? (
          <button className="sc-paction ml-1" onClick={() => send({ type: "overlay", view: "open" })} data-tip="Choisir ton copilote et lancer l'écoute">
            Démarrer
          </button>
        ) : null}

        {phase !== "ended" && <CopilotMenu surface="overlay" state={state} send={send} theme={theme} setTheme={setTheme} prefs={prefs} updatePrefs={updatePrefs} />}
      </div>

      {/* Problème de capture : une ligne, une action. */}
      {showIssue && (
        <div className="sc-issue sc-float sc-fade pointer-events-auto" role="alert">
          <span className="min-w-0 flex-1">{issueText}</span>
          {status?.action === "micPermission" && (
            <button className="sc-link whitespace-nowrap" onClick={() => send({ type: "openMicPermission" })}>
              Autoriser le micro
            </button>
          )}
          <button className="sc-pbtn !size-7" onClick={() => setDismissedIssue(issueText)} aria-label="Masquer ce message">
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Réponse en préparation (bouton Aide) */}
      {live && state.helpPending && (
        <div className="sc-pending sc-float sc-fade pointer-events-auto" role="status">
          <span className="sc-shimmer" aria-hidden="true" />
          Je prépare une réponse…
        </div>
      )}

      {/* Réplique */}
      {cardVisible && shown && !state.helpPending && (
        <article
          key={shown.clientId}
          className="sc-pcard sc-float sc-drop pointer-events-auto"
          aria-live="polite"
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") hide();
          }}
        >
          <header className="sc-pcard-head">
            <span className="sc-kind" style={{ ["--kind" as string]: KIND_STYLE[shown.kind].color }}>
              <span className="sc-kind-dot" aria-hidden="true" />
              {SUGGESTION_KINDS[shown.kind].short}
            </span>
            {shown.title.trim().toLowerCase() !== SUGGESTION_KINDS[shown.kind].short.toLowerCase() && <span className="min-w-0 truncate">{shown.title}</span>}
            <span className="sc-pcard-tools" data-keep={Boolean(shown.pinned)}>
              <PinButton className="sc-pbtn" pinned={shown.pinned} onPin={(v) => send({ type: "pin", clientId: shown.clientId, pinned: v })} />
              <button className="sc-pbtn" onClick={hide} aria-label="Replier la suggestion" data-tip="Replier (Échap)" data-tip-align="end">
                <ChevronUp className="size-4" />
              </button>
            </span>
          </header>

          <p className="sc-pquote" data-size={prefs.textSize} data-plain={!shown.say}>
            {shown.say && (
              <span className="sc-qmark" aria-hidden="true">
                «
              </span>
            )}
            {prefs.readingGuide ? <RevealText text={shown.say ?? shown.body} /> : <Rich text={shown.say ?? shown.body} />}
            {shown.say && (
              <span className="sc-qmark" aria-hidden="true">
                »
              </span>
            )}
          </p>

          {(shown.say || shown.triggerText) && (
            <>
              <button className="sc-why-toggle" onClick={() => setWhy((d) => !d)} aria-expanded={why}>
                {shown.say ? "Pourquoi cette réponse ?" : "Contexte"}
                <ChevronDown className={cn("size-3.5 transition-transform", why && "rotate-180")} />
              </button>
              {why && (
                <div className="sc-why sc-fade">
                  {shown.say && (
                    <p>
                      <Rich text={shown.body} />
                    </p>
                  )}
                  {shown.triggerText && (
                    <p>
                      <b>Ton prospect :</b> « {shown.triggerText} »
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          {!atLatest && (
            <div className="sc-pcard-foot">
              <button className="sc-link" onClick={() => setIndex(null)}>
                {newer > 1 ? `${newer} suggestions plus récentes` : "1 suggestion plus récente"} · revenir à la dernière
              </button>
            </div>
          )}
        </article>
      )}

      {toast && (
        <button className="sc-toast sc-fade pointer-events-auto block max-w-[520px] rounded-xl px-3 py-2.5 text-left text-[12.5px] shadow-lg" onClick={onDismissToast}>
          {toast}
        </button>
      )}
    </div>
  );
}
