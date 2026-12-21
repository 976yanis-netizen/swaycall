"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, Check, Clock3, MessagesSquare, FileText, ChartNoAxesCombined, ClipboardList, Layers3 } from "lucide-react";
import type { Primary } from "./config";
import { billingPeriods, euros, includedFeatures, priceFor, pricingPlans, type BillingPeriod } from "./pricing-data";
import styles from "./pricing.module.css";

const workflow = [
  { icon: ClipboardList, title: "Prépare", text: "Tes offres, tes arguments et le contexte du prospect." },
  { icon: MessagesSquare, title: "Échange", text: "Les bonnes questions et des réponses en direct." },
  { icon: FileText, title: "Retrouve", text: "La transcription et les suggestions de tes appels." },
  { icon: ChartNoAxesCombined, title: "Progresse", text: "Le suivi de tes ventes et de tes performances." },
];

export function Pricing({ primary }: { primary: Primary }) {
  const [period, setPeriod] = useState<BillingPeriod>(billingPeriods[0]);
  const pro = pricingPlans[1];
  const proPrice = priceFor(pro.monthly, period);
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
        <p className={styles.notice}>Tarifs et volumes indicatifs pour le lancement · Aucun paiement pendant l’inscription.</p>
        <div className={styles.cards}>
          {pricingPlans.map((plan) => {
            const price = priceFor(plan.monthly, period);
            return (
              <article key={plan.name} className={`${styles.plan} ${plan.featured ? styles.featured : ""}`}>
                <div className={styles.planHeader}>
                  <h2>{plan.name}</h2>
                  {plan.featured && <span className={styles.recommended}>Recommandé</span>}
                </div>
                <p className={styles.description}>{plan.description}</p>
                <div className={styles.priceBlock}>
                  <div className={styles.priceLine}>
                    <strong>{euros(price.perMonth)}</strong><span>/ mois</span>
                    {period.discount > 0 && <del>{euros(plan.monthly)}</del>}
                  </div>
                  <p>{euros(price.total)} facturés {period.invoice}</p>
                </div>
                <div className={styles.quota}>
                  <Clock3 size={22} aria-hidden="true" />
                  <div><strong>{plan.hours} h</strong><span> de copilote / mois</span></div>
                  <div className={styles.meter} aria-hidden="true"><i style={{ width: `${plan.hours / 50 * 100}%` }} /></div>
                </div>
                <div className={styles.limits}><Layers3 size={17} aria-hidden="true" /><span>{plan.copilots} copilote{plan.copilots > 1 ? "s" : ""} personnalisé{plan.copilots > 1 ? "s" : ""} · {plan.offers} offres</span></div>
                <Link className={styles.cta} href={primary.href} aria-label={`${primary.label} – ${plan.name}`}>{primary.label}<ArrowRight size={17} aria-hidden="true" /></Link>
                <div className={styles.features}>
                  <h3>Inclus dans ton offre</h3>
                  <ul>{includedFeatures.map((feature) => <li key={feature}><Check size={16} aria-hidden="true" />{feature}</li>)}</ul>
                </div>
              </article>
            );
          })}
        </div>
        <a href="#comparatif" className={styles.compareLink}>Comparer les offres en détail <ArrowDown size={16} aria-hidden="true" /></a>
      </section>

      <section className={styles.value} aria-labelledby="pricing-value-title">
        <div className={styles.sectionHeading}>
          <h2 id="pricing-value-title">Un seul espace, du premier mot à la prochaine vente.</h2>
          <p>Retrouve les étapes de ton rendez-vous dans SwayCall, plutôt que de jongler entre plusieurs outils.</p>
        </div>
        <div className={styles.valueGrid}>
          <ol className={styles.workflow}>
            {workflow.map(({ icon: Icon, title, text }) => <li key={title}><span className={styles.workflowIcon}><Icon size={22} aria-hidden="true" /></span><div><h3>{title}</h3><p>{text}</p></div><Check size={18} className={styles.workflowCheck} aria-hidden="true" /></li>)}
          </ol>
          <div className={styles.valueOffer}>
            <span>Avec SwayCall Pro</span>
            <div className={styles.valuePrice}><strong>{euros(proPrice.perMonth)}</strong><span>/ mois</span></div>
            <p>{euros(proPrice.total)} facturés {period.invoice}</p>
            <div className={styles.valueDivider} />
            <p className={styles.valueDetail}>{pro.hours} heures de copilote et toutes les fonctionnalités essentielles, réunies dans un abonnement.</p>
            <Link href="/demo" className={styles.valueCta}>Essayer la démo gratuitement <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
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
