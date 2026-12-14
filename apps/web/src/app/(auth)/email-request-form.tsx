"use client";

import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Field, FormAlert, SubmitButton } from "@/components/forms/form-bits";
import type { ActionResult } from "@/lib/server/action-result";

/** Formulaire "une adresse email → un lien envoyé", partagé par l'inscription et le mot de passe oublié. */
export function EmailRequestForm({
  action,
  submitLabel,
}: {
  action: (state: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, null);
  if (state?.ok) {
    return (
      <div className="sc-fade-up flex gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-brand-600" />
        <p className="text-sm leading-relaxed font-medium text-brand-900">{state.message}</p>
      </div>
    );
  }
  return (
    <form action={formAction} className="grid gap-4">
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <Field label="Adresse email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required className="h-11" placeholder="toi@entreprise.fr" />
      </Field>
      <SubmitButton size="lg" className="h-11 text-[14px] font-semibold" pendingLabel="Envoi…">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
