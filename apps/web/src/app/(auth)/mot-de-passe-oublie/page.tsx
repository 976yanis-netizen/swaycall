import type { Metadata } from "next";
import { AuthHeading } from "../auth-heading";
import { EmailRequestForm } from "../email-request-form";
import { requestPasswordReset } from "../actions";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function ForgotPasswordPage() {
  return (
    <div className="sc-fade-up">
      <AuthHeading title="Mot de passe oublié">Indique ton adresse email, on t&apos;envoie un lien pour en choisir un nouveau.</AuthHeading>
      <div className="mt-8">
        <EmailRequestForm action={requestPasswordReset} submitLabel="Envoyer le lien" />
      </div>
    </div>
  );
}
