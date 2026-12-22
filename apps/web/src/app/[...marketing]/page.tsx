import { MarketingContainer } from "@/components/marketing/container";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { isMarketingPath, marketingPages } from "@swaycall/shared/marketing";
import { getCurrentUser } from "@/lib/server/session";
import { publicEnv } from "@/lib/env";
import { SiteMeasure } from "@/components/measure/site-measure";
import { SiteHeader } from "@/components/landing/site-header";
import { SiteFooter, HeroBackdrop } from "@/components/landing/site-shell";
import { SheetMain } from "@/components/landing/sheet-main";
import { LocaleProvider } from "@/components/landing/locale-context";
import { tr } from "@/components/landing/i18n";
import { FinalCta } from "@/components/landing/landing-page";
import { primaryCta } from "@/components/marketing/config";
import { features } from "@/components/marketing/product";
import { guides } from "@/components/marketing/guides";
import { describe } from "@/components/marketing/catalog";
import { Content } from "@/components/marketing/content";

type Props = { params: Promise<{ marketing: string[] }> };
async function resolve({ params }: Props) {
  const path = "/" + (await params).marketing.join("/");
  if (!isMarketingPath(path)) notFound();
  return { path, ...describe(path) };
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { path, intro: description } = await resolve(props);
  const title = guides[path]?.title ?? marketingPages[path];
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index: true, follow: true },
    openGraph: { url: path, title, description, type: guides[path] ? "article" : "website", siteName: "SwayCall", locale: "fr_FR" },
    twitter: { card: "summary_large_image", title, description },
  };
}
export default async function MarketingPage(props: Props) {
  const { path, title, intro } = await resolve(props);
  const signedIn = Boolean(await getCurrentUser()),
    t = tr("fr"),
    primary = primaryCta(signedIn, t);
  const parent = path.slice(0, path.lastIndexOf("/"));
  const trail = [
    { href: "/", label: "Accueil" },
    ...(isMarketingPath(parent) ? [{ href: parent, label: marketingPages[parent] }] : []),
    { href: path, label: marketingPages[path] },
  ];
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(({ href, label }, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: label,
      item: new URL(href, publicEnv.appUrl).href,
    })),
  };
  return (
    <LocaleProvider locale="fr">
      <div className="sc-landing min-h-svh bg-[#030605]">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
        {!signedIn && <SiteMeasure path={path} />}
        <SheetMain>
          <SiteHeader page="home" primary={primary} signedIn={signedIn} />
          <div className={"mk-hero overflow-hidden" + (path === "/tarifs" ? " mk-hero-tall" : "")}>
            <HeroBackdrop />
            <nav className="mk-crumbs" aria-label="Fil d’Ariane">
              {trail.slice(0, -1).map((item) => (
                <Link className="inline-flex items-center gap-2" key={item.href} href={item.href}>
                  {item.label}
                  <ChevronRight size={14} />
                </Link>
              ))}
              <span aria-current="page">
                {marketingPages[path]}
                {features[path]?.future && " · À venir"}
              </span>
            </nav>
            <h1>{title}</h1>
            <p>{intro}</p>
          </div>
          <MarketingContainer>
            <div className="mk-overlap" data-zone={marketingPages[path]}>
              <Content key={path} path={path} primary={primary} />
            </div>
          </MarketingContainer>
          <FinalCta primary={primary} t={t} secondary="/#comment-ca-marche" />
        </SheetMain>
        <SiteFooter signedIn={signedIn} locale="fr" />
      </div>
    </LocaleProvider>
  );
}
