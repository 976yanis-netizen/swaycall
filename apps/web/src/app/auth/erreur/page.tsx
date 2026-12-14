import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function AuthErrorPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Ton espace n&apos;a pas pu être chargé</h1>
        <p className="mt-2 max-w-md text-muted-foreground">
          Ton compte semble incomplet. Déconnecte-toi puis reconnecte-toi. Si le problème persiste, contacte l&apos;équipe SwayCall.
        </p>
      </div>
      <form action="/auth/deconnexion" method="post" className="flex gap-3">
        <Button type="submit" variant="outline">Se déconnecter</Button>
        <Button asChild><Link href="/accueil">Réessayer</Link></Button>
      </form>
    </div>
  );
}
