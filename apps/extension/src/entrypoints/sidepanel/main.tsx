import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import "@/ui/styles.css";
import { CopilotApp } from "@/ui/copilot-app";
import { LogoMark, Pill } from "@/ui/components";
import { useAppState } from "@/ui/use-app-state";
import { useActiveTab } from "@/ui/use-active-tab";
import { useTheme } from "@/ui/use-theme";
import { ThemeButton } from "@/ui/components";

/** Panneau latéral natif de Chrome : même session que l'overlay, affichée à côté de la réunion. */
function SidePanel() {
  const tab = useActiveTab();
  const { state, send, toast } = useAppState("sidepanel", tab.id ?? undefined);
  const callTab = state.call?.phase === "live" ? state.call.tabId : null;
  const { theme, toggle } = useTheme();
  return (
    <div className={`sc-root flex h-screen flex-col bg-[var(--background)] ${theme === "dark" ? "dark" : ""}`}>
      <header className="flex items-center justify-between border-b bg-white px-4 py-3">
        <span className="inline-flex items-center gap-2 text-[15px] font-extrabold tracking-tight">
          <LogoMark /> SwayCall
        </span>
        <span className="flex items-center gap-1.5">
        <ThemeButton theme={theme} onToggle={toggle} />
        {callTab != null && <Pill tone={state.call?.transcription === "demo" ? "warn" : "danger"} pulse>{state.call?.transcription === "demo" ? "Démo" : "En écoute"}</Pill>}
        </span>
      </header>
      <CopilotApp surface="sidepanel" state={state} send={send} tabId={callTab ?? tab.id} inMeeting={callTab != null || tab.inMeeting} />
      {toast && <div className="mx-3 mb-3 rounded-xl sc-toast px-3 py-2.5 text-[12.5px]">{toast}</div>}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<SidePanel />);
