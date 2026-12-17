import { createRoot } from "react-dom/client";
import { LifeBuoy } from "lucide-react";
import "@fontsource-variable/manrope";
import "@/ui/styles.css";
import { CopilotApp } from "@/ui/copilot-app";
import { CopilotMenu } from "@/ui/copilot-menu";
import { Logo, cn } from "@/ui/components";
import { StatusIndicator, copilotStatus } from "@/ui/status";
import { useAppState } from "@/ui/use-app-state";
import { useActiveTab } from "@/ui/use-active-tab";
import { usePrefs } from "@/ui/use-prefs";
import { useTheme } from "@/ui/use-theme";

/**
 * Panneau latéral natif de Chrome : espace de consultation (suggestions, transcription) de la même
 * session que le prompteur. En-tête : logo, état, menu. Aucune rangée de boutons.
 */
function SidePanel() {
  const tab = useActiveTab();
  const { state, send, toast } = useAppState("sidepanel", tab.id ?? undefined);
  const call = state.call;
  const active = call && (call.phase === "live" || call.phase === "starting" || call.phase === "ending");
  const callTab = call?.phase === "live" ? call.tabId : null;
  const { theme, set: setTheme } = useTheme();
  const { prefs, update: updatePrefs } = usePrefs();
  const status = active ? copilotStatus(state) : null;
  // L'Aide n'est proposée ici que si le prompteur n'est pas affiché sur la réunion (pas de doublon).
  const showHelp = call?.phase === "live" && !call.paused && state.ui.overlay === "hidden";

  return (
    <div className={cn("sc-root flex h-screen flex-col bg-[var(--background)]", theme === "dark" && "dark")}>
      <header className="sc-panel-head sc-float !border-x-0 !border-t-0 !bg-[var(--card)]">
        <Logo height={17} />
        {status && <StatusIndicator status={status} className="ml-1 min-w-0" />}
        <span className="ml-auto flex items-center gap-1">
          {showHelp && (
            <button className="sc-paction" onClick={() => send({ type: "help" })} disabled={state.helpPending} data-tip="Obtenir une suggestion maintenant" data-tip-align="end">
              <LifeBuoy className={cn("size-3.5", state.helpPending && "animate-spin")} /> Aide
            </button>
          )}
          <CopilotMenu surface="sidepanel" state={state} send={send} theme={theme} setTheme={setTheme} prefs={prefs} updatePrefs={updatePrefs} />
        </span>
      </header>
      <CopilotApp surface="sidepanel" state={state} send={send} tabId={callTab ?? tab.id} inMeeting={callTab != null || tab.inMeeting} />
      {toast && <div className="sc-toast sc-fade mx-3 mb-3 rounded-xl px-3 py-2.5 text-[12.5px]">{toast}</div>}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<SidePanel />);
