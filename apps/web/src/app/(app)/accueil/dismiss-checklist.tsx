"use client";

import { RotateCcw } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { updatePreferences } from "@/app/(app)/parametres/actions";
import styles from "./accueil.module.css";

/** Réaffiche le module (préférence enregistrée côté serveur, donc retrouvée sur tous les appareils). */
async function showSetup() {
  if (!(await savePreference(false))) toast.error("Impossible de réafficher la configuration. Réessaie.");
}

/** Enregistre la préférence ; une coupure réseau est traitée comme un échec, sans casser la page. */
async function savePreference(hidden: boolean) {
  try {
    const r = await updatePreferences({ hide_getting_started: hidden });
    return r.ok;
  } catch {
    return false;
  }
}

/** Masque le module, avec un « Annuler » immédiat pour rattraper un clic par erreur. */
export function DismissChecklistButton() {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={styles.headingLink}
      disabled={pending}
      aria-label="Masquer la configuration du copilote"
      onClick={() =>
        start(async () => {
          if (!(await savePreference(true))) {
            toast.error("Impossible de masquer la configuration. Réessaie.");
            return;
          }
          toast("Configuration masquée", {
            description: "Tu peux la réafficher à tout moment depuis l'accueil.",
            duration: 8000,
            action: { label: "Annuler", onClick: () => void showSetup() },
          });
        })
      }
    >
      Masquer
    </button>
  );
}

export function ShowChecklistButton() {
  const [pending, start] = useTransition();
  return (
    <button type="button" className={styles.link} disabled={pending} onClick={() => start(showSetup)}>
      <RotateCcw size={13} aria-hidden="true" /> Réafficher
    </button>
  );
}
