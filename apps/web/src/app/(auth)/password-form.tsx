"use client";

import { useActionState } from "react";
import { Field, FormAlert, SubmitButton } from "@/components/forms/form-bits";
import { setPassword } from "./actions";
import { PasswordInput } from "./password-input";

export function PasswordForm({ next, submitLabel }: { next: string; submitLabel: string }) {
  const [state, action] = useActionState(setPassword, null);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <Field label="Nouveau mot de passe" htmlFor="password">
        <PasswordInput id="password" name="password" autoComplete="new-password" minLength={8} required placeholder="8 caractères minimum" />
      </Field>
      <Field label="Confirme ton mot de passe" htmlFor="confirm">
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" minLength={8} required />
      </Field>
      <SubmitButton size="lg" className="mt-1 h-11 text-[14px] font-semibold" pendingLabel="Enregistrement…">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
