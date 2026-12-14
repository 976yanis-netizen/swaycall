import type { Metadata } from "next";
import { PasswordForm } from "../password-form";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default function ResetPasswordPage() {
  return (
    <div className="sc-fade-up">
      <h1 className="text-[28px] font-extrabold tracking-[-0.03em]">Choisis un nouveau mot de passe</h1>
      <p className="mt-2 mb-8 text-[15px] text-muted-foreground">Tu seras connecté·e automatiquement ensuite.</p>
      <PasswordForm next="/accueil" submitLabel="Enregistrer mon mot de passe" />
    </div>
  );
}
