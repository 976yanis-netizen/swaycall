import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import "@/ui/styles.css";
import { CopilotApp } from "@/ui/copilot-app";
import { LogoMark, Pill } from "@/ui/components";
import { useAppState } from "@/ui/use-app-state";
import { useActiveTab } from "@/ui/use-active-tab";

/** Panneau latéral natif de Chrome : même session que l'overlay, affichée à côté de la réunion. */
function SidePanel() {
  const tab = useActiveTab();
  const { state, send, toast } = useAppState("sidepanel", tab.id ?? undefined);
  const callTab = state.call?.phase === "live" ? state.call.tabId : null;
  return (
    <div className="sc-root flex h-screen flex-col bg-[var(--background)]">
      <header className="flex items-center justify-between border-b bg-white px-4 py-3">
        <span className="inline-flex items-center gap-2 text-[15px] font-extrabold tracking-tight">
          <LogoMark /> SwayCall
        </span>
        {callTab != null && <Pill tone={state.call?.transcription === "demo" ? "warn" : "danger"} pulse>{state.call?.transcription === "demo" ? "Démo" : "En écoute"}</Pill>}
      </header>
      <CopilotApp surface="sidepanel" state={state} send={send} tabId={callTab ?? tab.id} inMeeting={callTab != null || tab.inMeeting} />
      {toast && <div className="mx-3 mb-3 rounded-xl bg-[var(--foreground)] px-3 py-2.5 text-[12.5px] text-white">{toast}</div>}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<SidePanel />);
