"use client";

import { X } from "lucide-react";
import { useTransition } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { updatePreferences } from "@/app/(app)/parametres/actions";

export function DismissChecklistButton() {
  const [pending, start] = useTransition();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label="Masquer la checklist"
          disabled={pending}
          onClick={() => start(async () => void (await updatePreferences({ hide_getting_started: true })))}
          className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent>Masquer</TooltipContent>
    </Tooltip>
  );
}
