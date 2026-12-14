import { useEffect, useState } from "react";
import { platformFor } from "@/lib/platforms";

/** Onglet actif de la fenêtre courante (popup et panneau latéral). */
export function useActiveTab() {
  const [tab, setTab] = useState<{ id: number | null; inMeeting: boolean; url: string | null }>({ id: null, inMeeting: false, url: null });
  useEffect(() => {
    const read = async () => {
      const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
      const url = t?.url ?? null;
      setTab({ id: t?.id ?? null, url, inMeeting: Boolean(platformFor(url)?.isInMeeting(url ?? "")) });
    };
    void read();
    const onActivated = () => void read();
    const onUpdated = (_id: number, info: chrome.tabs.OnUpdatedInfo) => info.url && void read();
    chrome.tabs.onActivated.addListener(onActivated);
    chrome.tabs.onUpdated.addListener(onUpdated);
    return () => {
      chrome.tabs.onActivated.removeListener(onActivated);
      chrome.tabs.onUpdated.removeListener(onUpdated);
    };
  }, []);
  return tab;
}
