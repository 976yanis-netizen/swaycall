"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Field, FormAlert, SubmitButton } from "@/components/forms/form-bits";
import { signInWithPassword } from "../actions";
import { PasswordInput } from "../password-input";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signInWithPassword, null);
  return (
    <form action={action} className="grid gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <Field label="Adresse email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required className="h-11" placeholder="toi@entreprise.fr" />
      </Field>
      <Field label="Mot de passe" htmlFor="password">
        <PasswordInput id="password" name="password" autoComplete="current-password" required placeholder="Ton mot de passe" />
      </Field>
      <SubmitButton size="lg" className="mt-1 h-11 text-[14px] font-semibold" pendingLabel="Connexion…">
        Se connecter <ArrowRight />
      </SubmitButton>
      <Link
        href="/mot-de-passe-oublie"
        className="mx-auto mt-1 text-[13.5px] font-semibold underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
      >
        Mot de passe oublié ?
      </Link>
    </form>
  );
}
