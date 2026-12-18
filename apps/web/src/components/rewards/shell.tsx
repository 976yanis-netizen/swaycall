import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getCurrentUser } from "@/lib/server/session";
import { SiteMeasure } from "@/components/measure/site-measure";
import { SiteHeader } from "@/components/landing/site-header";
import { SiteFooter, HeroBackdrop } from "@/components/landing/site-shell";
import { SheetMain } from "@/components/landing/sheet-main";
import { LocaleProvider } from "@/components/landing/locale-context";
import { tr } from "@/components/landing/i18n";
import { primaryCta } from "@/components/marketing/config";
import { MarketingContainer } from "@/components/marketing/container";
import "./rewards.css";

/**
 * Cadre commun des pages Rewards : en-tête et pied de page du site vitrine, hero sombre, feuille blanche.
 * `measure` : seule la page publique est comptée dans l'audience (jamais l'espace membre).
 */
export async function RewardsShell({
  crumbs,
  hero,
  children,
  measure = false,
  heroClassName = "",
}: {
  crumbs: { href: string; label: string }[];
  hero: React.ReactNode;
  children: React.ReactNode;
  measure?: boolean;
  heroClassName?: string;
}) {
  const signedIn = Boolean(await getCurrentUser());
  const primary = primaryCta(signedIn, tr("fr"));
  return (
    <LocaleProvider locale="fr">
      <div className="sc-landing rw min-h-svh bg-[#030605]">
        {measure && !signedIn && <SiteMeasure path="/rewards" />}
        <SheetMain>
          <SiteHeader page="home" primary={primary} signedIn={signedIn} />
          <div className={"mk-hero rw-hero overflow-hidden " + heroClassName}>
            <HeroBackdrop />
            <nav className="mk-crumbs" aria-label="Fil d’Ariane">
              {crumbs.slice(0, -1).map((item) => (
                <Link className="inline-flex items-center gap-2" key={item.href} href={item.href}>
                  {item.label}
                  <ChevronRight size={14} />
                </Link>
              ))}
              <span aria-current="page">{crumbs.at(-1)?.label}</span>
            </nav>
            {hero}
          </div>
          <MarketingContainer>
            <div className="mk-overlap">{children}</div>
          </MarketingContainer>
        </SheetMain>
        <SiteFooter signedIn={signedIn} locale="fr" />
      </div>
    </LocaleProvider>
  );
}
