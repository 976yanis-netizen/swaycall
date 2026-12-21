"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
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

/** « Tes rendez-vous » : onglets À venir / Passés (contenus rendus côté serveur). Sans rendez-vous à venir mais avec un historique, on ouvre « Passés ». */
export function MeetingsTabs({
  upcoming,
  past,
  action,
  initialTab = "upcoming",
}: {
  upcoming: React.ReactNode;
  past: React.ReactNode;
  action: React.ReactNode;
  initialTab?: "upcoming" | "past";
}) {
  const [tab, setTab] = useState<"upcoming" | "past">(initialTab);
  const id = useId();
  const tabs = [
    { key: "upcoming", label: "À venir" },
    { key: "past", label: "Passés" },
  ] as const;
  return (
    <>
      <div className={styles.blockHead}>
        <div className={styles.tabsHead}>
          <h2 id="rdv-titre">Tes rendez-vous</h2>
          <div role="tablist" aria-labelledby="rdv-titre" className={styles.tabs}>
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                id={`${id}-${t.key}`}
                aria-selected={tab === t.key}
                aria-controls={`${id}-${t.key}-panel`}
                tabIndex={tab === t.key ? 0 : -1}
                onClick={() => setTab(t.key)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    const next = tab === "upcoming" ? "past" : "upcoming";
                    setTab(next);
                    document.getElementById(`${id}-${next}`)?.focus();
                  }
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {action}
      </div>
      <div role="tabpanel" id={`${id}-upcoming-panel`} aria-labelledby={`${id}-upcoming`} hidden={tab !== "upcoming"}>
        {upcoming}
      </div>
      <div role="tabpanel" id={`${id}-past-panel`} aria-labelledby={`${id}-past`} hidden={tab !== "past"}>
        {past}
      </div>
    </>
  );
}
