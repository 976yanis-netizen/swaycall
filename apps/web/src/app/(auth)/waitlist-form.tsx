"use client";

import { useActionState, useEffect } from "react";
import { CircleCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Field, FormAlert, SubmitButton } from "@/components/forms/form-bits";
import { sendSiteEvent } from "@/components/measure/site-measure";
import { joinWaitlist } from "./actions";

/** Inscription à la liste d'attente : seulement l'adresse email. */
export function WaitlistForm() {
  const [state, formAction] = useActionState(joinWaitlist, null);
  const sent = state?.ok === true;
  useEffect(() => {
    // Sans l'adresse : seulement le fait que le formulaire a été envoyé.
    if (sent) sendSiteEvent({ kind: "signup", path: "/liste-attente" });
  }, [sent]);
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
      <Field label="Adresse email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="h-11" placeholder="toi@entreprise.fr" />
      </Field>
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
