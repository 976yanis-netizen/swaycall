"use client";

import { useState, useTransition } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/forms/form-bits";
import { cn } from "@/lib/utils";
import { sendFeedback } from "@/lib/actions/feedback";

const KINDS = [
  { value: "idea", label: "Idée" },
  { value: "bug", label: "Problème" },
  { value: "question", label: "Question" },
  { value: "other", label: "Autre" },
] as const;

export function FeedbackForm() {
  const [kind, setKind] = useState<(typeof KINDS)[number]["value"]>("idea");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await sendFeedback({ kind, message });
          if (!r.ok) {
            setError(r.fieldErrors?.message ?? r.error);
            return;
          }
          setError(undefined);
          setMessage("");
          toast.success(r.message);
        });
      }}
    >
      <div role="radiogroup" aria-label="Type de retour" className="grid grid-cols-4 gap-1 rounded-xl bg-secondary/60 p-1">
        {KINDS.map((k) => (
          <button
            key={k.value}
            type="button"
            role="radio"
            aria-checked={kind === k.value}
            onClick={() => setKind(k.value)}
            className={cn("rounded-lg py-1.5 text-[13px] font-semibold transition-colors", kind === k.value ? "bg-card shadow-xs" : "text-muted-foreground hover:text-foreground")}
          >
            {k.label}
          </button>
        ))}
      </div>
      <Field label="Ton message" htmlFor="feedback-message" error={error}>
        <Textarea id="feedback-message" rows={6} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Dis-nous tout…" />
      </Field>
      <Button type="submit" disabled={pending || message.trim().length < 3}>
        {pending ? <Loader2 className="animate-spin" /> : <Send />} Envoyer
      </Button>
    </form>
  );
}
