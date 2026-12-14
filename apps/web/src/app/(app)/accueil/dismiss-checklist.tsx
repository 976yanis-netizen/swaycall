"use client";

import { RotateCcw, X } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { updatePreferences } from "@/app/(app)/parametres/actions";

/** Réaffiche la checklist (préférence enregistrée côté serveur, donc retrouvée sur tous les appareils). */
async function showChecklist() {
  const r = await updatePreferences({ hide_getting_started: false });
  if (!r.ok) toast.error("Impossible de réafficher la checklist. Réessaie.");
}

/** Masque la checklist, avec un « Annuler » immédiat pour rattraper un clic par erreur. */
export function DismissChecklistButton() {
  const [pending, start] = useTransition();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label="Masquer la checklist"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await updatePreferences({ hide_getting_started: true });
              if (!r.ok) {
                toast.error("Impossible de masquer la checklist. Réessaie.");
                return;
              }
              toast("Checklist « Bien démarrer » masquée", {
                description: "Tu peux la réafficher à tout moment depuis l'accueil.",
                duration: 8000,
                action: { label: "Annuler", onClick: () => void showChecklist() },
              });
            })
          }
          className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent>Masquer</TooltipContent>
    </Tooltip>
  );
}

export function ShowChecklistButton() {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(showChecklist)}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-[12.5px] font-semibold transition-colors hover:bg-secondary disabled:opacity-60"
    >
      <RotateCcw className="size-3.5" /> Réafficher
    </button>
  );
}
