import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Eye, EyeOff, ExternalLink, MoreHorizontal, Pause, Play, Power, Settings2 } from "lucide-react";
import type { AppState } from "@/lib/state";
import type { UiCommand } from "@/lib/messages";
import { openSidePanelNow } from "@/lib/side-panel";
import { cn } from "./components";
import type { Prefs } from "./use-prefs";
import type { Theme } from "./use-theme";

export type MenuSurface = "overlay" | "sidepanel" | "popup";

interface MenuProps {
  surface: MenuSurface;
  state: AppState;
  send: (cmd: UiCommand) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  prefs: Prefs;
  updatePrefs: (p: Partial<Prefs>) => void;
  /** Onglet de la réunion (popup) pour ouvrir le panneau latéral. */
  tabId?: number | null;
  className?: string;
}

/**
 * Menu à trois points : toutes les actions secondaires, au même endroit sur chaque surface.
 * Niveau 2 (affichage, pause, désactivation) en un clic ; niveau 3 (apparence) dans « Paramètres ».
 */
export function CopilotMenu(props: MenuProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"main" | "settings" | "confirm">("main");
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const close = (focusTrigger = true) => {
    setOpen(false);
    setView("main");
    if (focusTrigger) triggerRef.current?.focus();
  };

  // Clic en dehors : on ferme (composedPath traverse le Shadow DOM de l'overlay).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !e.composedPath().includes(wrapRef.current)) close(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open]);

  // Focus sur le premier élément à chaque ouverture ou changement de vue.
  useEffect(() => {
    if (!open) return;
    const first = menuRef.current?.querySelector<HTMLElement>("[data-autofocus], button:not(:disabled)");
    first?.focus();
  }, [open, view]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (view !== "main") setView("main");
      else close();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])];
    if (!items.length) return;
    e.preventDefault();
    // Dans l'overlay, l'élément actif est celui du Shadow DOM, pas du document.
    const root = menuRef.current?.getRootNode() as Document | ShadowRoot | undefined;
    const cur = items.findIndex((el) => el === root?.activeElement);
    const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (cur + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[next]?.focus();
  };

  return (
    <div ref={wrapRef} className={cn("relative", props.className)} onKeyDown={open ? onKeyDown : undefined}>
      <button
        ref={triggerRef}
        className="sc-pbtn"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Plus d'actions"
        data-tip="Plus d'actions"
        data-tip-align="end"
      >
        <MoreHorizontal className="size-[18px]" />
      </button>
      {open && (
        <div ref={menuRef} className="sc-menu sc-float" role="menu" aria-label="Actions SwayCall">
          {view === "main" && <MainView {...props} onClose={() => close()} onView={setView} />}
          {view === "settings" && <SettingsView {...props} onBack={() => setView("main")} />}
          {view === "confirm" && (
            <div className="sc-confirm" role="alertdialog" aria-label="Désactiver le copilote">
              <h3>Désactiver le copilote ?</h3>
              <p>Ton rendez-vous continuera normalement. La transcription déjà captée est enregistrée.</p>
              <div className="sc-confirm-actions">
                <button className="sc-mbtn" onClick={() => setView("main")}>
                  Annuler
                </button>
                <button
                  className="sc-mbtn"
                  data-primary="true"
                  data-autofocus
                  onClick={() => {
                    props.send({ type: "stop" });
                    close(false);
                  }}
                >
                  Désactiver
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MainView({ surface, state, send, tabId, onClose, onView }: MenuProps & { onClose: () => void; onView: (v: "settings" | "confirm") => void }) {
  const call = state.call;
  const live = call?.phase === "live";
  const active = live || call?.phase === "starting";
  const current = state.ui.sidePanelOpen ? "full" : state.ui.display;
  const prompterHidden = state.ui.overlay === "hidden";
  const context = [call?.copilotName, call?.offerName].filter(Boolean).join(" · ");

  const setDisplay = (mode: "discreet" | "prompter" | "full") => {
    if (mode === "full" && !state.ui.sidePanelOpen) {
      // Chrome n'ouvre le panneau que dans le prolongement direct du clic.
      openSidePanelNow(surface, surface === "popup" ? (tabId ?? call?.tabId ?? null) : -1);
    }
    send({ type: "display", mode });
    onClose();
  };

  return (
    <>
      {live && (context || call.suggestions === "openai") && (
        <p className="sc-menu-context">
          {context}
          {call.suggestions === "openai" && (
            <>
              {context && <br />}
              Suggestions IA (expérimental)
            </>
          )}
        </p>
      )}
      {live && (
        <>
          <p className="sc-menu-label" id="sc-display-label">
            Affichage
          </p>
          <div className="sc-seg" role="radiogroup" aria-labelledby="sc-display-label">
            <SegButton checked={current === "discreet"} onClick={() => setDisplay("discreet")} tip="La barre seule. Les suggestions s'annoncent sans s'afficher.">
              Discret
            </SegButton>
            <SegButton checked={current === "prompter"} onClick={() => setDisplay("prompter")} tip="La barre et la suggestion du moment (recommandé).">
              Prompteur
            </SegButton>
            <SegButton checked={current === "full"} onClick={() => setDisplay("full")} tip="Le prompteur et le panneau latéral : historique et transcription.">
              Complet
            </SegButton>
          </div>
          <div className="sc-menu-sep" />
          <MenuItem
            icon={call.paused ? <Play /> : <Pause />}
            onClick={() => {
              send({ type: "pause", paused: !call.paused });
              onClose();
            }}
          >
            {call.paused ? "Reprendre l'écoute" : "Mettre en pause"}
          </MenuItem>
        </>
      )}
      {(live || surface !== "overlay") && (
        <MenuItem
          icon={prompterHidden ? <Eye /> : <EyeOff />}
          kbd={surface === "overlay" ? "Alt+Maj+H" : undefined}
          onClick={() => {
            send({ type: "overlay", view: prompterHidden ? (live ? "prompter" : "minimized") : "hidden" });
            onClose();
          }}
        >
          {prompterHidden ? "Afficher sur la réunion" : surface === "overlay" ? "Masquer SwayCall" : "Masquer de la réunion"}
        </MenuItem>
      )}
      <MenuItem icon={<Settings2 />} end={<ChevronRight className="size-4" />} onClick={() => onView("settings")}>
        Paramètres
      </MenuItem>
      {active && (
        <>
          <div className="sc-menu-sep" />
          <MenuItem icon={<Power />} onClick={() => onView("confirm")}>
            Désactiver le copilote
          </MenuItem>
        </>
      )}
    </>
  );
}

function SettingsView({ state, send, theme, setTheme, prefs, updatePrefs, onBack }: MenuProps & { onBack: () => void }) {
  return (
    <>
      <button className="sc-mitem !h-8 !px-2" onClick={onBack} data-autofocus>
        <ChevronLeft /> Paramètres
      </button>
      <div className="sc-menu-sep" />
      <p className="sc-menu-label">Thème</p>
      <div className="sc-seg" role="radiogroup" aria-label="Thème">
        <SegButton checked={theme === "light"} onClick={() => setTheme("light")}>
          Clair
        </SegButton>
        <SegButton checked={theme === "dark"} onClick={() => setTheme("dark")}>
          Sombre
        </SegButton>
      </div>
      <p className="sc-menu-label">Taille du texte</p>
      <div className="sc-seg" role="radiogroup" aria-label="Taille du texte">
        <SegButton checked={prefs.textSize === "small"} onClick={() => updatePrefs({ textSize: "small" })}>
          Petite
        </SegButton>
        <SegButton checked={prefs.textSize === "normal"} onClick={() => updatePrefs({ textSize: "normal" })}>
          Normale
        </SegButton>
        <SegButton checked={prefs.textSize === "large"} onClick={() => updatePrefs({ textSize: "large" })}>
          Grande
        </SegButton>
      </div>
      <p className="sc-menu-label">Position du prompteur</p>
      <div className="sc-seg" role="radiogroup" aria-label="Position du prompteur">
        <SegButton checked={prefs.position === "left"} onClick={() => updatePrefs({ position: "left" })}>
          Gauche
        </SegButton>
        <SegButton checked={prefs.position === "center"} onClick={() => updatePrefs({ position: "center" })}>
          Centre
        </SegButton>
        <SegButton checked={prefs.position === "right"} onClick={() => updatePrefs({ position: "right" })}>
          Droite
        </SegButton>
      </div>
      <div className="sc-menu-sep" />
      <Switch on={prefs.readingGuide} onChange={(v) => updatePrefs({ readingGuide: v })} hint="Les mots apparaissent au rythme de la lecture.">
        Lecture guidée
      </Switch>
      <Switch on={prefs.autoCollapse} onChange={(v) => updatePrefs({ autoCollapse: v })} hint="La suggestion se replie après une minute.">
        Repli automatique
      </Switch>
      <Switch on={prefs.autoEnd} onChange={(v) => updatePrefs({ autoEnd: v })} hint="Le copilote se désactive quand tu quittes la réunion.">
        Fin automatique
      </Switch>
      {state.auth.status === "signed_in" && (
        <>
          <div className="sc-menu-sep" />
          <MenuItem icon={<ExternalLink />} onClick={() => send({ type: "openApp", path: "/extension" })}>
            Réglages du compte
          </MenuItem>
        </>
      )}
    </>
  );
}

function MenuItem({ icon, children, onClick, kbd, end }: { icon: ReactNode; children: ReactNode; onClick: () => void; kbd?: string; end?: ReactNode }) {
  return (
    <button className="sc-mitem" role="menuitem" onClick={onClick}>
      {icon}
      <span className="truncate">{children}</span>
      {kbd && <kbd>{kbd}</kbd>}
      {end && <span className="sc-mitem-end">{end}</span>}
    </button>
  );
}

function SegButton({ checked, onClick, children, tip }: { checked: boolean; onClick: () => void; children: ReactNode; tip?: string }) {
  return (
    <button role="menuitemradio" aria-checked={checked} onClick={onClick} title={tip}>
      {children}
    </button>
  );
}

function Switch({ on, onChange, children, hint }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode; hint: string }) {
  return (
    <button className="sc-switch-row" role="menuitemcheckbox" aria-checked={on} onClick={() => onChange(!on)}>
      <span>
        {children}
        <small>{hint}</small>
      </span>
      <span className="sc-switch" data-on={on} aria-hidden="true" />
    </button>
  );
}
