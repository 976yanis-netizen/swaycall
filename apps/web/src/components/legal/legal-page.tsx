import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PublicAnalytics } from "@/components/analytics/public-analytics";

/** Informations légales de l'éditeur, en un seul endroit. */
export const LEGAL = {
  editor: "Yanis Mhidini EI (entrepreneur individuel)",
  siren: "992 563 106",
  address: "7F rue de l'Ermitage, 76700 Rogerville",
  email: "teamswaycall@gmail.com",
  updated: "17 décembre 2026",
};

/** Mise en page sobre des pages légales : logo, titre, texte court. */
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main data-zone="page_legale" className="min-h-dvh bg-background text-foreground">
      <PublicAnalytics />
      <div className="mx-auto max-w-[680px] px-5 py-12 sm:py-16">
        <Link href="/" aria-label="SwayCall, accueil" className="inline-flex">
          <Logo className="h-7" />
        </Link>
        <h1 className="mt-10 text-[32px] font-bold tracking-[-0.02em]">{title}</h1>
        <p className="mt-2 text-[13.5px] text-muted-foreground">Dernière mise à jour : {LEGAL.updated}</p>
        <div className="mt-8 flex flex-col gap-7 text-[15px] leading-relaxed text-foreground/80 [&_h2]:mb-1.5 [&_h2]:text-[16px] [&_h2]:font-semibold [&_h2]:text-foreground [&_a]:underline [&_a]:underline-offset-2">
          {children}
        </div>
        <p className="mt-12 text-[13.5px]">
          <Link href="/" className="text-muted-foreground underline underline-offset-2 hover:text-foreground">
            Retour à l&apos;accueil
          </Link>
        </p>
      </div>
    </main>
  );
}
