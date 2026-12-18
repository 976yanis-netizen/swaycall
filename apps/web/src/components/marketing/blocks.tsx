import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { marketingPages, type MarketingPath } from "@swaycall/shared/marketing";
import { PORTRAITS } from "../landing/scene-bits";
import { features } from "./product";
import { audiences } from "./audiences";
import { stories } from "./stories";
import { describe } from "./catalog";
import { plans, proof, type Primary } from "./config";

export function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="mk-text">
      {children}
      <ArrowRight size={17} />
    </Link>
  );
}
export function Rows({ paths, preview = false }: { paths: MarketingPath[]; preview?: boolean }) {
  return (
    <div className="mk-grid">
      {paths.map((path) => {
        const face = audiences[path]?.portrait ?? stories.find((s) => s.path === path)?.portrait;
        return (
          <Link className="mk-row" key={path} href={path} prefetch={false}>
            {face && <Image src={PORTRAITS[face] + "-avatar.webp"} alt="" width={48} height={48} />}
            <span>
              {marketingPages[path]}
              {features[path]?.future && <small> · À venir</small>}
              {preview && <p>{describe(path).intro}</p>}
            </span>
            <ArrowUpRight size={19} />
          </Link>
        );
      })}
    </div>
  );
}
export function Related({ paths }: { paths: MarketingPath[] }) {
  return (
    <section className="mk-block mk-related">
      <h2 className="mb-2">Pour aller plus loin</h2>
      <Rows paths={paths} />
    </section>
  );
}
export function FAQ({ items }: { items: [string, string][] }) {
  return (
    <section className="mk-block mk-faq">
      <h2>Questions fréquentes</h2><div className="border-t">
      {items.map(([q, a]) => (
        <details key={q} className="border-b py-5">
          <summary className="flex items-center justify-between gap-5 text-base font-bold">
            {q}
            <ChevronDown size={17} className="shrink-0" />
          </summary>
          <p className="pt-3">{a}</p>
        </details>
      ))}</div>
    </section>
  );
}
export { Results } from "./performance";
export function Access({ primary }: { primary: Primary }) {
  return (
    <div className="mk-panel" data-zone="Accès">
      <span className="mk-kicker">Bêta privée</span>
      <h2>Prépare ton offre et teste le prompteur.</h2>
      <p>
        Une fois invité, tu peux préparer un rendez-vous, lancer le copilote sur Google Meet et retrouver tes échanges dans ton espace. Les
        tarifs publics restent à définir.
      </p>
      <Link className="mk-button" href={primary.href}>
        {primary.label}
        <ArrowRight size={18} />
      </Link>
    </div>
  );
}
export function Pricing({ primary }: { primary: Primary }) {
  if (!plans.length) return <Access primary={primary} />;
  return (
    <>
      <div className="mk-grid">
        {plans.map((plan) => (
          <article className="mk-panel" key={plan.name}>
            <h2>{plan.name}</h2>
            <p>{plan.monthly} par mois</p>
            {plan.yearly && <p>{plan.yearly} par an</p>}
            <Link className="mk-button" href={plan.href}>
              Choisir {plan.name}
            </Link>
          </article>
        ))}
      </div>
      <div className="overflow-auto">
        <table className="mt-8 w-full text-left">
          <caption>Fonctionnalités et limites</caption>
          <thead>
            <tr>
              <th>Offre</th>
              {plans.map((plan) => (
                <th key={plan.name}>{plan.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(new Set(plans.flatMap((p) => Object.keys(p.limits)))).map((key) => (
              <tr key={key} className="border-b">
                <th className="py-4">{key}</th>
                {plans.map((plan) => (
                  <td key={plan.name}>{plan.limits[key] ?? "—"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
export function Proof() {
  return proof.length ? (
    <section className="mk-band mk-container">
      <h2>Chez nos utilisateurs</h2>
      {proof.map((item) => (
        <figure key={item.source + item.text}>
          {item.logo && <Image width={120} height={56} src={item.logo} alt={item.source} />}
          <blockquote>{item.text}</blockquote>
          <figcaption>{item.href ? <a href={item.href}>{item.source}</a> : item.source}</figcaption>
        </figure>
      ))}
    </section>
  ) : null;
}
