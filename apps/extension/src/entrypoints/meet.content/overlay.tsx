import { useCallback, useEffect, useRef, useState } from "react";
import { EyeOff, Minus, PanelRight } from "lucide-react";
import { platformFor } from "@/lib/platforms";
import { CopilotApp } from "@/ui/copilot-app";
import { Logo, LogoMark, cn } from "@/ui/components";
import { copilotStatus } from "@/ui/status";
import { usePrefs } from "@/ui/use-prefs";
import { useTheme } from "@/ui/use-theme";
import { useAppState } from "@/ui/use-app-state";
import { PrompterBar } from "./prompter";
import { openSidePanelNow } from "@/lib/side-panel";
import { safeChrome } from "@/lib/ext-context";

interface Pos {
  right: number;
  top: number;
}
const POS_KEY = "overlayPos";
const SIZE_KEY = "overlaySize";
interface Size {
  w: number;
  h: number;
}
const DEFAULT_SIZE: Size = { w: 380, h: 600 };
const clampSize = (s: Size): Size => ({
  w: Math.round(Math.min(Math.max(320, s.w), Math.min(760, window.innerWidth - 32))),
  h: Math.round(Math.min(Math.max(360, s.h), window.innerHeight - 32)),
});
const clampPos = (p: Pos, w: number, h: number): Pos => ({
  right: Math.min(Math.max(8, p.right), Math.max(8, window.innerWidth - w - 8)),
  top: Math.min(Math.max(8, p.top), Math.max(8, window.innerHeight - h - 8)),
});

/** Meet est une application monopage : on suit l'URL pour n'afficher l'overlay qu'en réunion. */
function useInMeeting() {
  const check = () => Boolean(platformFor(location.href)?.isInMeeting(location.href));
  const [inMeeting, setInMeeting] = useState(check);
  useEffect(() => {
    const id = setInterval(() => setInMeeting(check()), 1000);
    return () => clearInterval(id);
  }, []);
  return inMeeting;
}

/**
 * Fin du rendez-vous : une fois les commandes d'appel vues, leur disparition durable (l'utilisateur
 * a quitté la réunion) clôt la session. Le délai évite toute fausse alerte pendant un changement de
 * mise en page ; si les commandes ne sont jamais repérées, rien n'est déclenché (repli manuel).
 */
const LEFT_AFTER_MS = 5_000;
function useMeetingEndDetection(enabled: boolean) {
  useEffect(() => {
    const platform = platformFor(location.href);
    if (!enabled || !platform?.hasCallControls) return;
    let seen = false;
    let goneSince: number | null = null;
    let sent = false;
    const id = setInterval(() => {
      if (platform.hasCallControls!(document)) {
        seen = true;
        goneSince = null;
        return;
      }
      if (!seen || sent) return;
      goneSince ??= Date.now();
      if (Date.now() - goneSince >= LEFT_AFTER_MS) {
        sent = true;
        void safeChrome(() => chrome.runtime.sendMessage({ type: "meeting/left" }));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [enabled]);
}

export function Overlay() {
  const inMeeting = useInMeeting();
  const { state, send, toast, ownTabId, orphaned, dismissToast } = useAppState("overlay");
  const [pos, setPos] = useState<Pos>({ right: 16, top: 72 });
  const cardRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ x: number; y: number; start: Pos } | null>(null);
  const [size, setSize] = useState<Size>(DEFAULT_SIZE);
  const resize = useRef<{ x: number; y: number; start: Size } | null>(null);
  const { theme, set: setTheme } = useTheme();
  const { prefs, update: updatePrefs } = usePrefs();

  useEffect(() => {
    void safeChrome(() => chrome.storage.local.get([POS_KEY, SIZE_KEY])).then((r) => {
      if (!r) return;
      if (r[POS_KEY]) setPos(r[POS_KEY] as Pos);
      if (r[SIZE_KEY]) setSize(clampSize(r[SIZE_KEY] as Size));
    });
  }, []);

  // Redimensionnement par le coin bas gauche : la carte est ancrée à droite, elle grandit vers la gauche.
  const onResizeDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    resize.current = { x: e.clientX, y: e.clientY, start: size };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onResizeMove = (e: React.PointerEvent) => {
    if (!resize.current) return;
    const r = resize.current;
    setSize(clampSize({ w: r.start.w - (e.clientX - r.x), h: r.start.h + (e.clientY - r.y) }));
  };
  const onResizeUp = () => {
    if (!resize.current) return;
    resize.current = null;
    void safeChrome(() => chrome.storage.local.set({ [SIZE_KEY]: size }));
  };

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      drag.current = { x: e.clientX, y: e.clientY, start: pos };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [pos],
  );
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const el = cardRef.current;
    const next = { right: drag.current.start.right - (e.clientX - drag.current.x), top: drag.current.start.top + (e.clientY - drag.current.y) };
    setPos(clampPos(next, el?.offsetWidth ?? 360, el?.offsetHeight ?? 200));
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    void safeChrome(() => chrome.storage.local.set({ [POS_KEY]: pos }));
  };

  const call = state.call;
  const live = call?.phase === "live";
  const callElsewhere = live && ownTabId != null && call.tabId !== ownTabId;
  const callHere = Boolean(call && ownTabId != null && call.tabId === ownTabId);
  const inCall = callHere && (call!.phase === "live" || call!.phase === "starting" || call!.phase === "ending");
  useMeetingEndDetection(inMeeting && live && callHere && prefs.autoEnd);
  const view = state.ui.overlay;
  const inSidePanel = state.ui.mode === "sidepanel" && state.ui.sidePanelOpen;
  // Rouvrir depuis l'onglet masqué ramène au prompteur si c'était l'affichage choisi.
  const reopenView = useRef<"open" | "prompter">("open");
  if (view === "prompter") reopenView.current = "prompter";
  else if (view !== "hidden") reopenView.current = "open";

  // Extension mise à jour ou rechargée : ce script ne peut plus rien faire, on le dit simplement.
  if (orphaned) {
    if (!inMeeting) return null;
    return (
      <div className="sc-root fixed top-2.5 left-1/2 z-[2147483646] -translate-x-1/2" role="status">
        <div className="flex items-center gap-3 rounded-full border bg-white py-1.5 pr-1.5 pl-3 text-[13px] shadow-lg">
          <LogoMark size={16} />
          <span>SwayCall a été mis à jour.</span>
          <button className="sc-btn-primary !h-8 !px-3 !text-[12.5px]" onClick={() => location.reload()}>
            Recharge la page Meet
          </button>
        </div>
      </div>
    );
  }

  // Pendant l'appel, la réunion n'accueille que le prompteur (le détail est dans le panneau latéral).
  // Avant et après l'appel, la carte de démarrage laisse la place au panneau s'il est ouvert.
  if (!inMeeting || callElsewhere || (!inCall && inSidePanel && view !== "prompter" && view !== "hidden")) return null;

  const root = cn("sc-root fixed z-[2147483646]", theme === "dark" && "dark");

  if (view === "hidden") {
    const status = callHere ? copilotStatus(state) : null;
    return (
      <button
        className={cn(root, "sc-float sc-edge top-1/2 right-0 -translate-y-1/2")}
        onClick={() => send({ type: "overlay", view: inCall ? "prompter" : reopenView.current })}
        data-tip={`Afficher SwayCall (Alt+Maj+H)${status ? ` · ${status.label}` : ""}`}
        data-tip-align="end"
        aria-label={`Afficher SwayCall${status ? `, ${status.label}` : ""}`}
      >
        <LogoMark size={16} />
        {status && (
          <span className="sc-status !h-auto !p-0" data-tone={status.tone} aria-hidden="true">
            <span className="sc-status-dot" />
          </span>
        )}
      </button>
    );
  }

  if (inCall || view === "prompter") {
    return (
      <PrompterBar state={state} send={send} toast={toast} onDismissToast={dismissToast} theme={theme} setTheme={setTheme} prefs={prefs} updatePrefs={updatePrefs} />
    );
  }

  if (view === "minimized") {
    return (
      <div className={root} style={{ right: pos.right, top: pos.top }} ref={cardRef}>
        <div
          className="sc-float flex cursor-grab items-center gap-1 rounded-full py-1 pr-1 pl-1.5 shadow-lg active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          <button className="flex items-center gap-2 rounded-full py-1 pr-2.5 pl-1 text-[13px] font-bold hover:bg-[var(--pr-hover)]" onClick={() => send({ type: "overlay", view: "open" })}>
            <LogoMark size={18} />
            Lancer SwayCall
          </button>
          <button className="sc-pbtn !size-7" onClick={() => send({ type: "overlay", view: "hidden" })} data-tip="Masquer (Alt+Maj+H)" data-tip-align="end" aria-label="Masquer">
            <EyeOff className="size-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const maximized = view === "maximized";
  return (
    <div
      className={root}
      style={maximized ? { right: 16, top: 16 } : { right: pos.right, top: pos.top }}
      ref={cardRef}
    >
      <div
        className={cn(
          "sc-float relative flex flex-col overflow-hidden rounded-3xl shadow-lg",
          maximized && "h-[calc(100vh-32px)] w-[440px]",
        )}
        style={maximized ? undefined : { width: size.w, height: Math.min(size.h, window.innerHeight - pos.top - 16) }}
      >
        <header
          className="flex cursor-grab items-center justify-between gap-2 border-b bg-white py-2 pr-2 pl-4 select-none active:cursor-grabbing"
          onPointerDown={maximized ? undefined : onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onDoubleClick={(e) => !(e.target as HTMLElement).closest("button") && send({ type: "overlay", view: maximized ? "open" : "maximized" })}
          title="Double-clic pour agrandir ou réduire"
        >
          <Logo height={16} />
          <span className="flex items-center">
            <button
              className="sc-pbtn"
              onClick={() => {
                openSidePanelNow("overlay", -1);
                send({ type: "overlay", view: "minimized" });
              }}
              data-tip="Ouvrir dans le panneau latéral"
              aria-label="Ouvrir dans le panneau latéral"
            >
              <PanelRight className="size-4" />
            </button>
            <button className="sc-pbtn" onClick={() => send({ type: "overlay", view: "minimized" })} data-tip="Réduire" data-tip-align="end" aria-label="Réduire">
              <Minus className="size-4" />
            </button>
          </span>
        </header>
        {/* Défilement si la carte est petite (redimensionnée) : rien n'est coupé. */}
        <div className="sc-scroll flex min-h-0 flex-1 flex-col overflow-y-auto">
          <CopilotApp surface="overlay" state={state} send={send} tabId={-1} inMeeting />
        </div>
        {toast && (
          <button className="mx-3 mb-3 rounded-xl sc-toast px-3 py-2.5 text-left text-[12.5px]" onClick={dismissToast}>
            {toast}
          </button>
        )}
        {!maximized && (
          <span
            className="sc-resize"
            onPointerDown={onResizeDown}
            onPointerMove={onResizeMove}
            onPointerUp={onResizeUp}
            title="Redimensionner"
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
}
