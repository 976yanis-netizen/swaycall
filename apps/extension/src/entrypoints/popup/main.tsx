import { createRoot } from "react-dom/client";
import { PanelRight, Settings } from "lucide-react";
import "@fontsource-variable/manrope";
import "@/ui/styles.css";
import { CopilotApp } from "@/ui/copilot-app";
import { LogoMark, Pill } from "@/ui/components";
import { useAppState } from "@/ui/use-app-state";
import { useActiveTab } from "@/ui/use-active-tab";
import { APP_URL } from "@/lib/config";

/**
 * Popup : point d'entrée qui « invoque » l'extension sur l'onglet (ce qui autorise la capture
 * audio de l'onglet). Le fermer n'interrompt jamais l'appel.
 */
function Popup() {
  const tab = useActiveTab();
  const { state, send, toast } = useAppState("popup", tab.id ?? undefined);
  const live = state.call?.phase === "live";

  const openSidePanel = async () => {
    if (tab.id == null) return;
    // Appel direct depuis le clic : Chrome exige un geste utilisateur.
    await chrome.sidePanel.setOptions({ tabId: tab.id, path: "sidepanel.html", enabled: true });
    await chrome.sidePanel.open({ tabId: tab.id });
    window.close();
  };

  return (
    <div className="sc-root flex h-[560px] w-[380px] flex-col bg-[var(--background)]">
      <header className="flex items-center justify-between border-b bg-white px-4 py-3">
        <span className="inline-flex items-center gap-2 text-[15px] font-extrabold tracking-tight">
          <LogoMark /> SwayCall
        </span>
        <div className="flex items-center gap-1">
          {live && <Pill tone={state.call?.transcription === "demo" ? "warn" : "danger"} pulse>{state.call?.transcription === "demo" ? "Démo" : "En écoute"}</Pill>}
          {tab.inMeeting && (
            <button className="sc-icon-btn" onClick={() => void openSidePanel()} title="Ouvrir dans le panneau latéral" aria-label="Ouvrir dans le panneau latéral">
              <PanelRight className="size-4" />
            </button>
          )}
          <button className="sc-icon-btn" onClick={() => void chrome.tabs.create({ url: `${APP_URL}/extension` })} title="Réglages de l'extension" aria-label="Réglages de l'extension">
            <Settings className="size-4" />
          </button>
        </div>
      </header>
      {live && state.call && tab.id !== state.call.tabId ? (
        <div className="m-4 rounded-2xl border bg-white p-4 text-[13px]">
          <p className="font-semibold">Un appel est en cours dans un autre onglet.</p>
          <button className="sc-btn-ghost mt-3" onClick={() => void chrome.tabs.update(state.call!.tabId, { active: true })}>
            Aller à la réunion
          </button>
        </div>
      ) : (
        <CopilotApp surface="popup" state={state} send={send} tabId={tab.id} inMeeting={tab.inMeeting} />
      )}
      {toast && <div className="mx-3 mb-3 rounded-xl bg-[var(--foreground)] px-3 py-2.5 text-[12.5px] text-white">{toast}</div>}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Popup />);
