import Link from "next/link";
import { Logo, LogoMark } from "@/components/brand/logo";
import { AuthShowcase } from "./auth-showcase";
import { AuthTopLink } from "./auth-top-link";

/**
 * Pages d'authentification : même cadre noir que l'application (le contenu est posé dans un panneau
 * blanc arrondi), avec à gauche un panneau sombre de présentation. Sur mobile, seul le formulaire reste.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-card lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-2 lg:bg-sidebar lg:p-2">
      <AuthShowcase />
      <div className="flex min-h-svh flex-col bg-card px-6 py-6 sm:px-10 lg:min-h-0 lg:rounded-[22px] lg:px-12 lg:py-8">
        <header className="flex items-center justify-between gap-4">
          <span className="lg:hidden">
            <Logo />
          </span>
          <LogoMark className="hidden size-8 lg:block" />
          <AuthTopLink />
        </header>
        <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">{children}</main>
        <footer className="flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-muted-foreground">
          <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>© {new Date().getFullYear()} SwayCall</span>
            <Link href="/mentions-legales" className="hover:text-foreground">
              Mentions légales
            </Link>
            <Link href="/confidentialite" className="hover:text-foreground">
              Confidentialité
            </Link>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-brand-500" />
            Bêta privée
          </span>
        </footer>
      </div>
    </div>
  );
}
