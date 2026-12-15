"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import styles from "./accueil.module.css";

const OPTIONS = [
  { value: 7, label: "7 derniers jours" },
  { value: 30, label: "30 derniers jours" },
  { value: 90, label: "90 derniers jours" },
] as const;

/** Sélecteur natif : la période passe dans l'URL pour que le serveur recalcule les quatre chiffres. */
export function PeriodSelect({ value }: { value: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <span className={styles.period}>
      <select
        aria-label="Période des indicateurs"
        value={value}
        disabled={pending}
        aria-busy={pending}
        onChange={(e) => {
          const next = Number(e.target.value);
          start(() => router.replace(next === 30 ? "/accueil" : `/accueil?periode=${next}`, { scroll: false }));
        }}
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={14} aria-hidden="true" />
    </span>
  );
}
