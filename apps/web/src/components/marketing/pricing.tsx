"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Check } from "lucide-react";
import { PORTRAITS } from "../landing/scene-bits";
import type { Primary } from "./config";
import { billingPeriods, euros, includedFeatures, priceFor, pricingPlans, type BillingPeriod } from "./pricing-data";
import styles from "./pricing.module.css";

/** Une étape = un personnage, un mot et un seul élément du produit. Les échanges sont fictifs. */
const workflow = [
  { title: "Prépare", portrait: "consultant", tone: styles.mint, visual: <><small>Objection à anticiper</small><b>« C’est trop cher. »</b></> },
  { title: "Échange", portrait: "trainer", tone: styles.deep, visual: <><small>À dire</small><b>« Trop cher par rapport à quoi ? »</b></> },
  { title: "Retrouve", portrait: "provider", tone: styles.sand, visual: <><small>Transcription</small><b><time>04:24</time> « Je compare deux devis. »</b></> },
  {
    title: "Progresse",
    portrait: "founder",
    tone: styles.green,
    visual: <><small>Tes rendez-vous</small><span className={styles.bars} aria-hidden="true">{[34, 48, 42, 63, 78, 100].map((height) => <i key={height} style={{ height: `${height}%` }} />)}</span></>,
  },
] as const;

export function Pricing({ primary }: { primary: Primary }) {
  const [period, setPeriod] = useState<BillingPeriod>(billingPeriods[0]);
  return (
    <div className={styles.pricing}>
      <section aria-label="Formules SwayCall">
        <fieldset className={styles.periods}>
          <legend className="sr-only">Période de facturation</legend>
          {billingPeriods.map((option) => (
            <label key={option.id} className={styles.period}>
              <input type="radio" name="billing-period" value={option.id} checked={period.id === option.id} onChange={() => setPeriod(option)} />
              <span>{option.label}{option.discount > 0 && <small>−{option.discount} %</small>}</span>
            </label>
          ))}
        </fieldset>
        <p className={styles.notice}>Tarifs et volumes indicatifs pour le lancement. Aucun paiement pendant l’inscription.</p>
        <div className={styles.cards}>
          {pricingPlans.map((plan) => {
            const price = priceFor(plan.monthly, period);
            return (
              <article key={plan.name} className={`${styles.plan} ${plan.featured ? styles.featured : ""}`}>
                {plan.featured && <span className={styles.recommended}>Recommandé</span>}
                <h2>{plan.name}</h2>
                <p className={styles.description}>{plan.description}</p>
                <div className={styles.priceLine}>
                  <strong>{euros(price.perMonth)}</strong><span>/ mois</span>
                  {period.discount > 0 && <del><span className="sr-only">Au lieu de </span>{euros(plan.monthly)}</del>}
                </div>
                <p className={styles.invoice}>{euros(price.total)} facturés {period.invoice}</p>
                <Link className={styles.cta} href={primary.href} aria-label={`${primary.label} – ${plan.name}`}>{primary.label}</Link>
                <ul className={styles.volumes}>
                  <li><strong>{plan.hours} h</strong> de copilote par mois</li>
                  <li><strong>{plan.copilots}</strong> {plan.copilots > 1 ? "copilotes personnalisés" : "copilote personnalisé"}</li>
                  <li><strong>{plan.offers}</strong> offres commerciales</li>
                </ul>
                <ul className={styles.features} aria-label="Inclus dans ton offre">
                  {includedFeatures.map((feature) => <li key={feature}><Check size={16} strokeWidth={2.4} aria-hidden="true" />{feature}</li>)}
                </ul>
              </article>
            );
          })}
        </div>
        <a href="#comparatif" className={styles.compareLink}>Comparer les offres en détail <ArrowDown size={16} aria-hidden="true" /></a>
      </section>

      <section className={styles.value} aria-labelledby="pricing-value-title">
        <h2 id="pricing-value-title">Un seul espace, du premier mot à la prochaine vente.</h2>
        <ol className={styles.workflow} tabIndex={0} aria-label="Les étapes de ton rendez-vous">
          {workflow.map(({ title, portrait, tone, visual }) => (
            <li key={title} className={tone}>
              <h3>{title}</h3>
              <Image src={`${PORTRAITS[portrait]}.webp`} alt="" width={480} height={780} sizes="300px" />
              <div className={styles.visual}>{visual}</div>
            </li>
          ))}
        </ol>
        <div className={styles.valueFoot}>
          <Link href="/demo" className={styles.valueCta}>Essayer la démo gratuitement <ArrowRight size={17} aria-hidden="true" /></Link>
          <small>Aperçus illustratifs</small>
        </div>
      </section>

      <section id="comparatif" className={styles.comparison} aria-labelledby="pricing-comparison-title">
        <div className={styles.sectionHeading}>
          <h2 id="pricing-comparison-title">Compare les 3 offres.</h2>
          <p>Les mêmes fonctionnalités essentielles, avec un volume adapté au nombre de rendez-vous que tu accompagnes.</p>
        </div>
        <div className={styles.tableScroll} role="region" aria-label="Tableau comparatif des offres" tabIndex={0}>
          <table className={styles.table}>
            <caption className="sr-only">Tarifs et fonctionnalités prévisionnels de SwayCall</caption>
            <thead><tr><th scope="col">Fonctionnalités</th>{pricingPlans.map((plan) => <th scope="col" key={plan.name} className={plan.featured ? styles.highlight : undefined}><strong>{plan.name}</strong><span>{euros(priceFor(plan.monthly, period).perMonth)} / mois</span></th>)}</tr></thead>
            <tbody>
              <tr className={styles.group}><th colSpan={4} scope="rowgroup">Volumes inclus</th></tr>
              {([
                ["Heures de copilote / mois", "hours"],
                ["Copilotes personnalisés", "copilots"],
                ["Offres commerciales", "offers"],
              ] as const).map(([label, key]) => <tr key={key}><th scope="row">{label}</th>{pricingPlans.map((plan) => <td key={plan.name} className={plan.featured ? styles.highlight : undefined}>{plan[key]}{key === "hours" ? " h" : ""}</td>)}</tr>)}
            </tbody>
            <tbody>
              <tr className={styles.group}><th colSpan={4} scope="rowgroup">Fonctionnalités essentielles</th></tr>
              {includedFeatures.map((feature) => <tr key={feature}><th scope="row">{feature}</th>{pricingPlans.map((plan) => <td key={plan.name} className={plan.featured ? styles.highlight : undefined}><Check className={styles.check} size={19} aria-hidden="true" /><span className="sr-only">Inclus</span></td>)}</tr>)}
              <tr><th scope="row">Google Meet sur Chrome</th>{pricingPlans.map((plan) => <td key={plan.name} className={plan.featured ? styles.highlight : undefined}><Check className={styles.check} size={19} aria-hidden="true" /><span className="sr-only">Inclus</span></td>)}</tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
