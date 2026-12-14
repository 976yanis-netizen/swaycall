import type { Metadata } from "next";
import { FormAlert } from "@/components/forms/form-bits";
import { safeNext } from "@/lib/supabase/proxy";
import { publicEnv } from "@/lib/env";
import { AuthHeading } from "../auth-heading";
import { Divider, GoogleButton } from "../google-button";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

const ERRORS: Record<string, string> = {
  not_invited: "SwayCall est en bêta privée : cette adresse n'a pas encore été invitée.",
  link_expired: "Ce lien a expiré ou a déjà été utilisé. Demande-en un nouveau.",
  oauth: "La connexion n'a pas abouti. Réessaie.",
};

export default async function LoginPage({ searchParams }: PageProps<"/connexion">) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null) ?? undefined;
  const errorKey = typeof sp.erreur === "string" ? sp.erreur : null;
  const error = errorKey ? (ERRORS[errorKey] ?? ERRORS.oauth) : null;

  return (
    <div className="sc-fade-up">
      <AuthHeading title="Content de te revoir">Connecte-toi pour retrouver ton copilote.</AuthHeading>
      <div className="mt-8 grid gap-4">
        {error && <FormAlert>{error}</FormAlert>}
        {publicEnv.googleAuthEnabled && <GoogleButton next={next} />}
      </div>
      {publicEnv.googleAuthEnabled ? <Divider label="ou avec ton email" /> : <div className="h-6" />}
      <LoginForm next={next} />
    </div>
  );
}
