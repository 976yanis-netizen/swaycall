import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EmailRequestForm } from "../email-request-form";
import { requestPasswordReset } from "../actions";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function ForgotPasswordPage() {
  return (
    <div className="sc-fade-up">
      <Link href="/connexion" className="mb-8 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Retour
      </Link>
      <h1 className="text-[28px] font-extrabold tracking-[-0.03em]">Mot de passe oublié</h1>
      <p className="mt-2 mb-8 text-[15px] leading-relaxed text-muted-foreground">
        Indique ton adresse email, on t&apos;envoie un lien pour en choisir un nouveau.
      </p>
      <EmailRequestForm action={requestPasswordReset} submitLabel="Envoyer le lien" />
    </div>
  );
}
