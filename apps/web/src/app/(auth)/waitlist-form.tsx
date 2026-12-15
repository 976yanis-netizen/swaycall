"use client";

import { useActionState } from "react";
import { CircleCheck } from "lucide-react";
import { ACTIVITY_TYPES } from "@swaycall/shared";
import { Input } from "@/components/ui/input";
import { Field, FormAlert, SubmitButton } from "@/components/forms/form-bits";
import { joinWaitlist } from "./actions";

/** Inscription à la liste d'attente : email obligatoire, prénom et activité facultatifs. */
export function WaitlistForm() {
  const [state, formAction] = useActionState(joinWaitlist, null);
  if (state?.ok) {
    return (
      <div className="sc-fade-up flex gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4">
        <CircleCheck className="mt-0.5 size-5 shrink-0 text-brand-600" />
        <p className="text-sm leading-relaxed font-medium text-brand-900">{state.message}</p>
      </div>
    );
  }
  return (
    <form action={formAction} className="grid gap-4">
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <Field label="Prénom" htmlFor="firstName" optional>
        <Input id="firstName" name="firstName" autoComplete="given-name" maxLength={80} className="h-11" placeholder="Camille" />
      </Field>
      <Field label="Adresse email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="h-11" placeholder="toi@entreprise.fr" />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-[13px] font-semibold text-foreground/90">
          Ton activité <span className="font-medium text-muted-foreground">(facultatif)</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {ACTIVITY_TYPES.map((a) => (
            <label key={a.value} className="cursor-pointer">
              <input type="radio" name="activity" value={a.value} className="peer sr-only" />
              <span className="inline-flex h-8.5 items-center rounded-full bg-card px-3.5 text-[13px] font-semibold text-foreground/80 ring-1 ring-border transition peer-checked:bg-brand-900 peer-checked:text-white peer-checked:ring-brand-900 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 hover:bg-secondary peer-checked:hover:bg-brand-900">
                {a.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {/* Champ piège : invisible pour les personnes, souvent rempli par les robots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Site web</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <SubmitButton size="lg" className="mt-1 h-11 text-[14px] font-semibold" pendingLabel="Inscription…">
        Rejoindre la liste d&apos;attente
      </SubmitButton>
    </form>
  );
}
