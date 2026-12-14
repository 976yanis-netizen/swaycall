import { useCallback, useEffect, useRef, useState } from "react";
import { EyeOff, Maximize2, Minimize2, Minus, PanelRight, PanelTop } from "lucide-react";
import { platformFor } from "@/lib/platforms";
import { CopilotApp } from "@/ui/copilot-app";
import { LogoMark, Orb, Pill, ThemeButton, cn } from "@/ui/components";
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

export function Overlay() {
  const inMeeting = useInMeeting();
  const { state, send, toast, ownTabId, orphaned, dismissToast } = useAppState("overlay");
  const [pos, setPos] = useState<Pos>({ right: 16, top: 72 });
  const cardRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ x: number; y: number; start: Pos } | null>(null);
  const [size, setSize] = useState<Size>(DEFAULT_SIZE);
  const resize = useRef<{ x: number; y: number; start: Size } | null>(null);
  const { theme, toggle: toggleTheme } = useTheme();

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

  // Le prompteur cohabite avec le panneau latéral ; la carte, elle, laisse la place au panneau.
  if (!inMeeting || callElsewhere || (inSidePanel && view !== "prompter")) return null;

  const root = cn("sc-root fixed z-[2147483646]", theme === "dark" && "dark");

  if (view === "hidden") {
    return (
      <button
        className={cn(root, "top-1/2 right-0 flex -translate-y-1/2 items-center gap-1.5 rounded-l-xl border border-r-0 bg-white py-2 pr-2 pl-2.5 shadow-md")}
        onClick={() => send({ type: "overlay", view: reopenView.current })}
        title="Afficher SwayCall"
        aria-label="Afficher SwayCall"
      >
        <Orb size={18} state={live ? "live" : "idle"} />
        {live && <span className="sc-pulse size-1.5 rounded-full bg-[#e0334a]" />}
      </button>
    );
  }

  if (view === "prompter") {
    return <PrompterBar state={state} send={send} toast={toast} onDismissToast={dismissToast} theme={theme} />;
  }

  if (view === "minimized") {
    const latest = state.suggestions.at(-1);
    return (
      <div className={root} style={{ right: pos.right, top: pos.top }} ref={cardRef}>
        <div
          className="flex max-w-[340px] cursor-grab items-center gap-2.5 rounded-full border bg-white/95 py-1.5 pr-1.5 pl-2 shadow-lg backdrop-blur active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          <Orb size={26} state={live ? "live" : "ready"} />
          <button className="min-w-0 text-left" onClick={() => send({ type: "overlay", view: "open" })}>
            <span className="block text-[12.5px] font-bold">{live ? (latest ? latest.title : "En écoute") : "SwayCall"}</span>
            <span className="block truncate text-[11.5px] text-[var(--muted-foreground)]">
              {live ? `${state.suggestions.length} suggestion${state.suggestions.length > 1 ? "s" : ""}` : "Ouvrir le copilote"}
            </span>
          </button>
          <button className="sc-icon-btn" onClick={() => send({ type: "overlay", view: "hidden" })} title="Masquer" aria-label="Masquer">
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
          "relative flex flex-col overflow-hidden rounded-3xl border bg-[var(--background)]/95 shadow-lg backdrop-blur-xl",
          maximized && "h-[calc(100vh-32px)] w-[440px]",
        )}
        style={maximized ? undefined : { width: size.w, height: Math.min(size.h, window.innerHeight - pos.top - 16) }}
      >
        <header
          className="flex cursor-grab items-center justify-between gap-2 border-b bg-white px-3.5 py-2.5 select-none active:cursor-grabbing"
          onPointerDown={maximized ? undefined : onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          <span className="inline-flex items-center gap-2 text-[14px] font-extrabold tracking-tight">
            <LogoMark size={18} /> SwayCall
            {live && (
              <Pill tone={call.transcription === "demo" ? "warn" : "danger"} pulse>
                {call.transcription === "demo" ? "Démo" : "En écoute"}
              </Pill>
            )}
          </span>
          <span className="flex items-center">
            <ThemeButton theme={theme} onToggle={toggleTheme} />
            <button className="sc-icon-btn" onClick={() => send({ type: "overlay", view: "prompter" })} title="Mode prompteur (en haut de la réunion)" aria-label="Mode prompteur">
              <PanelTop className="size-3.5" />
            </button>
            <button className="sc-icon-btn" onClick={() => {
                openSidePanelNow("overlay", -1);
                // Le prompteur reste en haut de la réunion, le panneau prend la place de la carte.
                send({ type: "overlay", view: "prompter" });
              }} title="Passer au panneau latéral" aria-label="Passer au panneau latéral">
              <PanelRight className="size-3.5" />
            </button>
            <button
              className="sc-icon-btn"
              onClick={() => send({ type: "overlay", view: maximized ? "open" : "maximized" })}
              title={maximized ? "Réduire la taille" : "Agrandir"}
              aria-label={maximized ? "Réduire la taille" : "Agrandir"}
            >
              {maximized ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
            </button>
            <button className="sc-icon-btn" onClick={() => send({ type: "overlay", view: "minimized" })} title="Minimiser" aria-label="Minimiser">
              <Minus className="size-3.5" />
            </button>
            <button className="sc-icon-btn" onClick={() => send({ type: "overlay", view: "hidden" })} title="Masquer" aria-label="Masquer">
              <EyeOff className="size-3.5" />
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
