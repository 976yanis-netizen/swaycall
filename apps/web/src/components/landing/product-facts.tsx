"use client";

import { LifeBuoy } from "lucide-react";
import Counter from "@/components/reactbits/Counter";
import { SoundWave } from "./scene-bits";

/**
 * Chiffres de la page d'accueil. Uniquement des faits vérifiables sur le produit (pas de résultats clients,
 * pas de nombre d'utilisateurs) : la règle « pas de statistique inventée » s'applique aussi ici.
 * Chaque fait a une petite illustration sobre qui montre la même chose que le chiffre.
 */
const FACTS = [
  { key: "kinds", value: 6, suffix: "", label: "types de suggestions", detail: "Réponse, objection, question, information importante, signal d'achat, opportunité." },
  { key: "help", value: 1, suffix: " clic", label: "pour demander de l'aide", detail: "Le bouton « Aide » te propose une réplique à la demande, sans rien taper." },
  { key: "audio", value: 0, suffix: " seconde", label: "d'audio brut conservée", detail: "Le son sert à la transcription en direct, puis il n'est jamais stocké." },
  { key: "fr", value: 100, suffix: " %", label: "en français", detail: "Interface, suggestions et copilote pensés pour vendre en français." },
] as const;

const KIND_COLORS = ["--sg-reply", "--sg-objection", "--sg-question", "--sg-key-info", "--sg-buying-signal", "--sg-opportunity"];

function FactArt({ k }: { k: (typeof FACTS)[number]["key"] }) {
  if (k === "kinds")
    return (
      <span className="flex gap-1.5" aria-hidden="true">
        {KIND_COLORS.map((c) => (
          <span key={c} className="size-3.5 rounded-full ring-2 ring-card" style={{ background: `var(${c})` }} />
        ))}
      </span>
    );
  if (k === "help")
    return (
      <span aria-hidden="true" className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[12px] font-bold text-brand-700 shadow-[0_0_20px_rgb(63_197_148/0.35)] ring-1 ring-brand-200">
        <LifeBuoy className="size-3.5" />
        Aide
      </span>
    );
  if (k === "audio") return <SoundWave bars={12} fade className="h-6 text-brand-500" />;
  return (
    <span aria-hidden="true" className="rounded-full bg-secondary px-3 py-1 text-[12px] font-bold text-secondary-foreground ring-1 ring-border">
      « Bonjour Camille »
    </span>
  );
}

export function ProductFacts() {
  return (
    <dl className="grid gap-px overflow-hidden rounded-[28px] bg-border ring-1 ring-border sm:grid-cols-2 lg:grid-cols-4">
      {FACTS.map((f) => (
        <div key={f.label} className="flex flex-col bg-card p-6 sm:p-7">
          <div className="order-1 flex h-7 items-center">
            <FactArt k={f.key} />
          </div>
          <dd className="order-2 mt-5 text-brand-900">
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
          <dt className="order-3 mt-3 text-[15px] font-bold tracking-[-0.01em] text-foreground">{f.label}</dt>
          <p className="order-4 mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{f.detail}</p>
        </div>
      ))}
    </dl>
  );
}
