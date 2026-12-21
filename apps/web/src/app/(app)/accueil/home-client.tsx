"use client";

import { useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, MessageCircle } from "lucide-react";
import { useAssistant } from "@/components/assistant/assistant-provider";
import styles from "./home.module.css";

/** Choix de la période de « Ton activité » (7, 30 ou 90 jours), gardé dans l'adresse. */
export function PeriodSelect({ value, periods }: { value: number; periods: readonly number[] }) {
  const router = useRouter();
  return (
    <label className={styles.period}>
      <span className="sr-only">Période</span>
      <select value={value} onChange={(e) => router.push(`/accueil?periode=${e.target.value}`, { scroll: false })}>
        {periods.map((p) => (
          <option key={p} value={p}>
            {p} derniers jours
          </option>
        ))}
      </select>
      <ChevronDown size={15} aria-hidden="true" />
    </label>
  );
}

/** Ouvre le panneau de l'assistant, comme le bouton de la barre latérale. */
export function AskAssistantRow() {
  const assistant = useAssistant();
  return (
    <button type="button" className={styles.quickRow} onClick={() => assistant.setOpen(true)}>
      <span className={styles.quickIcon}>
        <MessageCircle size={19} aria-hidden="true" />
      </span>
      <span className={styles.quickText}>
        <strong>Demander à l&apos;assistant</strong>
        <span>Un coup de main pour tes ventes</span>
      </span>
      <ChevronRight size={16} className={styles.chevron} aria-hidden="true" />
    </button>
  );
}
