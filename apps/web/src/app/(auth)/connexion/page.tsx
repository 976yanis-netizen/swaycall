import type { Metadata } from "next";
import Link from "next/link";
import { FormAlert } from "@/components/forms/form-bits";
import { safeNext } from "@/lib/supabase/proxy";
import { publicEnv } from "@/lib/env";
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
      <h1 className="text-[28px] font-extrabold tracking-[-0.03em]">Content de te revoir</h1>
      <p className="mt-2 text-[15px] text-muted-foreground">Connecte-toi pour retrouver ton copilote.</p>
      <div className="mt-8 grid gap-4">
        {error && <FormAlert>{error}</FormAlert>}
        {publicEnv.googleAuthEnabled && <GoogleButton next={next} />}
      </div>
      {publicEnv.googleAuthEnabled && <Divider />}
      {!publicEnv.googleAuthEnabled && <div className="h-6" />}
      <LoginForm next={next} />
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="font-semibold text-primary hover:underline">
          Rejoindre la bêta
        </Link>
      </p>
    </div>
  );
}
