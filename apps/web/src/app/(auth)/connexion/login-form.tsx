"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Field, FormAlert, SubmitButton } from "@/components/forms/form-bits";
import { signInWithPassword } from "../actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signInWithPassword, null);
  return (
    <form action={action} className="grid gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <Field label="Adresse email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required className="h-11" placeholder="toi@entreprise.fr" />
      </Field>
      <Field
        label={
          <span className="flex w-full items-center justify-between">
            Mot de passe
            <Link href="/mot-de-passe-oublie" className="text-[13px] font-semibold text-primary hover:underline">
              Mot de passe oublié ?
            </Link>
          </span>
        }
        htmlFor="password"
      >
        <Input id="password" name="password" type="password" autoComplete="current-password" required className="h-11" />
      </Field>
      <SubmitButton size="lg" className="mt-1 h-11 text-[14px] font-semibold" pendingLabel="Connexion…">
        Se connecter
      </SubmitButton>
    </form>
  );
}
