"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Lien en haut à droite : bascule connexion ↔ inscription, retour à la connexion ailleurs. */
export function AuthTopLink() {
  const pathname = usePathname();
  const [hint, label, href] =
    pathname === "/connexion"
      ? ["Pas encore de compte ?", "Rejoindre la liste d'attente", "/liste-attente"]
      : pathname === "/inscription" || pathname === "/liste-attente"
        ? ["Déjà un compte ?", "Se connecter", "/connexion"]
        : pathname.startsWith("/bienvenue")
          ? [null, null, null]
          : ["Tu te souviens ?", "Se connecter", "/connexion"];
  if (!href) return null;
  return (
    <p className="text-[13.5px] text-muted-foreground">
      <span className="hidden sm:inline">{hint} </span>
      <Link href={href} className="font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
        {label}
      </Link>
    </p>
  );
}
