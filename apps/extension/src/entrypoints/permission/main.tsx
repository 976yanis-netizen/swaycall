import { createRoot } from "react-dom/client";
import { useState } from "react";
import { Mic, CircleCheck, CircleAlert } from "lucide-react";
import "@/ui/styles.css";
import { Orb } from "@/ui/components";
import type { RuntimeMessage } from "@/lib/messages";

/**
 * Le document hors écran ne peut pas afficher la demande d'autorisation du micro.
 * Cette page de l'extension la demande une fois ; Chrome la mémorise ensuite pour l'extension.
 */
function PermissionPage() {
  const [status, setStatus] = useState<"idle" | "granted" | "denied">("idle");
  const ask = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      setStatus("granted");
      await chrome.runtime.sendMessage({ type: "mic/result", granted: true } satisfies RuntimeMessage);
      setTimeout(() => window.close(), 1500);
    } catch {
      setStatus("denied");
      await chrome.runtime.sendMessage({ type: "mic/result", granted: false } satisfies RuntimeMessage).catch(() => undefined);
    }
  };
  return (
    <div className="sc-root grid min-h-screen place-items-center bg-[var(--background)] p-6">
      <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white p-8 text-center shadow-lg">
        <div className="flex justify-center">
          <Orb size={56} />
        </div>
        <h1 className="mt-6 text-[22px] font-extrabold tracking-tight">Autoriser le micro</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--muted-foreground)]">
          SwayCall transcrit ta voix pendant tes rendez-vous, uniquement quand tu démarres le copilote. Aucun audio n&apos;est enregistré.
        </p>
        {status === "granted" ? (
          <p className="mt-6 inline-flex items-center gap-2 font-semibold text-[var(--brand-700)]">
            <CircleCheck className="size-5" /> Micro autorisé. Tu peux fermer cet onglet.
          </p>
        ) : (
          <button onClick={ask} className="sc-btn-primary mt-6 w-full">
            <Mic className="size-4" /> Autoriser le micro
          </button>
        )}
        {status === "denied" && (
          <p className="mt-4 flex items-start gap-2 text-left text-[13px] text-[var(--destructive)]">
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            Autorisation refusée. Clique sur l&apos;icône de cadenas dans la barre d&apos;adresse, autorise le micro, puis réessaie.
          </p>
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<PermissionPage />);
