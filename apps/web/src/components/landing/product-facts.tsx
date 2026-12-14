"use client";

import Counter from "@/components/reactbits/Counter";

/**
 * Chiffres de la page d'accueil. Uniquement des faits vérifiables sur le produit (pas de résultats clients,
 * pas de nombre d'utilisateurs) : la règle « pas de statistique inventée » s'applique aussi ici.
 */
const FACTS = [
  { value: 6, suffix: "", label: "types de suggestions", detail: "Réponse, objection, question, information importante, signal d'achat, opportunité." },
  { value: 1, suffix: " clic", label: "pour demander de l'aide", detail: "Le bouton « Aide » te propose une réplique à la demande, sans rien taper." },
  { value: 0, suffix: " seconde", label: "d'audio brut conservée", detail: "Le son sert à la transcription en direct, puis il n'est jamais stocké." },
  { value: 100, suffix: " %", label: "en français", detail: "Interface, suggestions et copilote pensés pour vendre en français." },
] as const;

export function ProductFacts() {
  return (
    <dl className="grid gap-px overflow-hidden rounded-[28px] bg-border ring-1 ring-border sm:grid-cols-2 lg:grid-cols-4">
      {FACTS.map((f) => (
        <div key={f.label} className="flex flex-col bg-card p-7">
          <dd className="order-1 text-brand-900">
            <Counter
              value={f.value}
              suffix={f.suffix}
              fontSize={46}
              fontWeight={800}
              duration={1.1}
              stagger={0.08}
              className="tracking-[-0.04em]"
            />
          </dd>
          <dt className="order-2 mt-3 text-[15px] font-bold tracking-[-0.01em] text-foreground">{f.label}</dt>
          <p className="order-3 mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{f.detail}</p>
        </div>
      ))}
    </dl>
  );
}
