import { createRoot } from "react-dom/client";
import { PanelRight } from "lucide-react";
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
 * Popup : point d'entrée qui « invoque » l'extension sur l'onglet (ce qui autorise la capture
 * audio de l'onglet). Le fermer n'interrompt jamais l'appel.
 */
function Popup() {
  const tab = useActiveTab();
  const { state, send, toast } = useAppState("popup", tab.id ?? undefined);
  const { theme, set: setTheme } = useTheme();
  const { prefs, update: updatePrefs } = usePrefs();
  const call = state.call;
  const live = call?.phase === "live";
  const status = call && call.phase !== "ended" ? copilotStatus(state) : null;

  const openSidePanel = async () => {
    if (tab.id == null) return;
    // Appel direct depuis le clic : Chrome exige un geste utilisateur.
    await chrome.sidePanel.setOptions({ tabId: tab.id, path: "sidepanel.html", enabled: true });
    await chrome.sidePanel.open({ tabId: tab.id });
    window.close();
  };

  return (
    <div className={cn("sc-root flex h-[560px] w-[380px] flex-col bg-[var(--background)]", theme === "dark" && "dark")}>
      <header className="sc-panel-head sc-float !border-x-0 !border-t-0 !bg-[var(--card)]">
        <Logo height={17} />
        {status && <StatusIndicator status={status} className="ml-1 min-w-0" />}
        <span className="ml-auto flex items-center gap-1">
          {tab.inMeeting && !state.ui.sidePanelOpen && (
            <button className="sc-pbtn" onClick={() => void openSidePanel()} data-tip="Ouvrir dans le panneau latéral" data-tip-align="end" aria-label="Ouvrir dans le panneau latéral">
              <PanelRight className="size-4" />
            </button>
          )}
          <CopilotMenu surface="popup" tabId={tab.id} state={state} send={send} theme={theme} setTheme={setTheme} prefs={prefs} updatePrefs={updatePrefs} />
        </span>
      </header>
      {live && call && tab.id !== call.tabId ? (
        <div className="m-4 rounded-2xl border bg-white p-4 text-[13px]">
          <p className="font-semibold">Un appel est en cours dans un autre onglet.</p>
          <button className="sc-btn-ghost mt-3" onClick={() => void chrome.tabs.update(call.tabId, { active: true })}>
            Aller à la réunion
          </button>
        </div>
      ) : (
        <CopilotApp surface="popup" state={state} send={send} tabId={tab.id} inMeeting={tab.inMeeting} />
      )}
      {toast && <div className="sc-toast sc-fade mx-3 mb-3 rounded-xl px-3 py-2.5 text-[12.5px]">{toast}</div>}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Popup />);
