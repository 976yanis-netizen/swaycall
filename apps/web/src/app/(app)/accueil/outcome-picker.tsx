"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CALL_OUTCOMES, type CallOutcome } from "@swaycall/shared";
import { setCallOutcome } from "@/lib/actions/calls";
import styles from "./accueil.module.css";

/**
 * Saisie du résultat commercial d'un rendez-vous. Un clic enregistre ; pour un contrat signé,
 * le montant est facultatif et peut être ajouté avant d'enregistrer.
 */
export function OutcomePicker({ callId, initial, initialAmount }: { callId: string; initial: CallOutcome | null; initialAmount: number | null }) {
  const router = useRouter();
  const amountId = useId();
  const [value, setValue] = useState<CallOutcome | null>(initial);
  const [amount, setAmount] = useState(initialAmount != null ? String(initialAmount) : "");
  const [pending, start] = useTransition();

  const save = (outcome: CallOutcome | null, amountValue: string | null) =>
    start(async () => {
      const r = await setCallOutcome(callId, { outcome, amount: amountValue });
      if (!r.ok) {
        toast.error(r.fieldErrors?.amount ?? r.error);
        return;
      }
      toast.success(r.message);
      router.refresh();
    });

  return (
    <div className={styles.outcome}>
      <div className={styles.outcomeOptions} role="group" aria-label="Résultat du rendez-vous">
        {CALL_OUTCOMES.map((o) => (
          <button
            key={o.value}
            type="button"
            className={styles.outcomeOption}
            data-tone={o.value}
            aria-pressed={value === o.value}
            disabled={pending}
            onClick={() => {
              setValue(o.value);
              // Le contrat signé attend un éventuel montant ; les autres résultats s'enregistrent tout de suite.
              if (o.value !== "won") save(o.value, null);
            }}
          >
            {value === o.value && <Check size={14} aria-hidden="true" />}
            {o.label}
          </button>
        ))}
      </div>
      {value === "won" && (
        <form
          className={styles.outcomeAmount}
          onSubmit={(e) => {
            e.preventDefault();
            save("won", amount);
          }}
        >
          <label htmlFor={amountId}>Montant signé (facultatif)</label>
          <div className={styles.outcomeAmountRow}>
            <span className={styles.amountField}>
              <input id={amountId} inputMode="decimal" autoComplete="off" placeholder="Ex. 4 500" value={amount} onChange={(e) => setAmount(e.target.value)} />
              <span aria-hidden="true">€ HT</span>
            </span>
            <button type="submit" className={styles.primary} disabled={pending}>
              {pending && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
              Enregistrer
            </button>
          </div>
        </form>
      )}
      {pending && value !== "won" && <p className={styles.outcomeSaving} role="status">Enregistrement…</p>}
    </div>
  );
}
