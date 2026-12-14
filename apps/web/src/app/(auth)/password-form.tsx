"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Field, FormAlert, SubmitButton } from "@/components/forms/form-bits";
import { setPassword } from "./actions";

export function PasswordForm({ next, submitLabel }: { next: string; submitLabel: string }) {
  const [state, action] = useActionState(setPassword, null);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <Field label="Nouveau mot de passe" htmlFor="password" hint="8 caractères minimum.">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="h-11" />
      </Field>
      <Field label="Confirme ton mot de passe" htmlFor="confirm">
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="h-11" />
      </Field>
      <SubmitButton size="lg" className="mt-1 h-11 text-[14px] font-semibold" pendingLabel="Enregistrement…">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
