"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, Check, CircleCheck, Copy, Link2, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { FormAlert, SubmitButton } from "@/components/forms/form-bits";
import { sendSiteEvent } from "@/components/measure/site-measure";
import { joinRewards, linkSwayCallAccount, redeemItem, requestRewardsLink, submitMission, updateRewardsProfile } from "@/lib/actions/rewards";
import type { ActionResult } from "@/lib/server/action-result";
import { pts } from "./labels";

function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label htmlFor="rw-website">Site web</label>
      <input id="rw-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
  );
}

function Success({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <div role="status" className={"rw-success sc-fade-up " + (dark ? "rw-success-dark" : "")}>
      <CircleCheck className="size-5 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

/** Inscription au programme (hero sombre ou bloc clair). */
export function JoinForm({ referral, dark = true, id }: { referral?: string | null; dark?: boolean; id?: string }) {
  const [state, action] = useActionState(joinRewards, null);
  useEffect(() => {
    if (state?.ok) sendSiteEvent({ kind: "signup", path: "/rewards" });
  }, [state?.ok]);
  if (state?.ok) return <Success dark={dark}>{state.message}</Success>;
  return (
    <form action={action} className={"rw-join " + (dark ? "rw-join-dark" : "")} id={id}>
      {referral && <input type="hidden" name="referral" value={referral} />}
      <Honeypot />
      <div className="rw-join-row">
        <label htmlFor={(id ?? "rw") + "-email"} className="sr-only">
          Adresse e-mail
        </label>
        <input id={(id ?? "rw") + "-email"} name="email" type="email" required maxLength={254} autoComplete="email" placeholder="toi@entreprise.fr" />
        <SubmitButton className="rw-join-button" pendingLabel="Envoi…">
          Rejoindre Rewards
          <ArrowRight className="size-4" />
        </SubmitButton>
      </div>
      {state && !state.ok && <p className="rw-join-error">{state.error}</p>}
    </form>
  );
}

export function LoginForm() {
  const [state, action] = useActionState(requestRewardsLink, null);
  if (state?.ok) return <Success>{state.message}</Success>;
  return (
    <form action={action} className="grid gap-3">
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <Honeypot />
      <label htmlFor="rw-login-email" className="text-[13px] font-semibold">
        Adresse e-mail
      </label>
      <Input id="rw-login-email" name="email" type="email" required maxLength={254} autoComplete="email" className="h-11" placeholder="toi@entreprise.fr" />
      <SubmitButton size="lg" className="mt-1 h-11 font-semibold" pendingLabel="Envoi…">
        Recevoir mon lien de connexion
      </SubmitButton>
    </form>
  );
}

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rw-copy">
      <Link2 className="size-4 shrink-0 text-brand-700" />
      <input readOnly value={url} aria-label="Ton lien de parrainage" onFocus={(e) => e.currentTarget.select()} />
      <Button
        type="button"
        size="sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            toast.error("Sélectionne le lien pour le copier manuellement.");
          }
        }}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "Copié" : "Copier"}
      </Button>
    </div>
  );
}

type Question = { label: string; options: string[] };

/** Envoi d'une mission : questionnaire, lien ou texte selon la mission. */
export function MissionForm({ missionId, validation, proof, questions }: { missionId: string; validation: string; proof: string; questions: Question[] }) {
  const [state, action] = useActionState<ActionResult | null, FormData>(submitMission, null);
  const router = useRouter();
  // Message d'abord, puis rafraîchissement : la carte passe à son nouvel état et le solde se met à jour.
  useEffect(() => {
    if (!state?.ok) return;
    if (state.message) toast.success(state.message);
    const t = setTimeout(() => router.refresh(), 1200);
    return () => clearTimeout(t);
  }, [state, router]);
  if (state?.ok) return <Success>{state.message}</Success>;
  return (
    <form action={action} className="rw-mission-form">
      <input type="hidden" name="missionId" value={missionId} />
      {validation === "form" &&
        questions.map((q, i) => (
          <fieldset key={q.label} className="grid gap-2">
            <legend className="mb-2 text-[14px] font-semibold">{q.label}</legend>
            {q.options.length ? (
              <div className="flex flex-wrap gap-2">
                {q.options.map((o) => (
                  <label key={o} className="rw-chip">
                    <input type="radio" name={`q${i}`} value={o} required onChange={(e) => syncAnswer(e.currentTarget.form, i, o)} />
                    <span>{o}</span>
                  </label>
                ))}
                <input type="hidden" name="answer" data-index={i} />
              </div>
            ) : (
              <Textarea name="answer" required minLength={3} maxLength={600} rows={3} />
            )}
          </fieldset>
        ))}
      {validation === "manual" && proof === "url" && (
        <label className="grid gap-2 text-[14px] font-semibold">
          Lien de preuve
          <Input name="proof" type="url" required pattern="https://.+" placeholder="https://" className="h-11 font-normal" />
        </label>
      )}
      {validation === "manual" && proof === "text" && (
        <label className="grid gap-2 text-[14px] font-semibold">
          Ton message
          <Textarea name="proof" required minLength={20} maxLength={2000} rows={4} className="font-normal" />
        </label>
      )}
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <SubmitButton className="justify-self-start" pendingLabel="Envoi…">
        {validation === "form" ? "Envoyer mes réponses" : "Envoyer pour vérification"}
      </SubmitButton>
    </form>
  );
}

// Les réponses à choix sont recopiées dans un champ « answer » à leur place, pour garder l'ordre des questions.
function syncAnswer(form: HTMLFormElement | null, index: number, value: string) {
  const field = form?.querySelector<HTMLInputElement>(`input[name="answer"][data-index="${index}"]`);
  if (field) field.value = value;
}

/** Confirmation avant de débiter les points (avec adresse si livraison). */
export function RedeemForm({ itemId, shipping, disabled, label, cost }: { itemId: string; shipping: boolean; disabled: boolean; label: string; cost: number }) {
  const [state, action] = useActionState(redeemItem, null);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  useEffect(() => {
    if (!state?.ok) return;
    if (state.message) toast.success(state.message);
    const t = setTimeout(() => router.refresh(), 1200);
    return () => clearTimeout(t);
  }, [state, router]);
  if (state?.ok) return <Success>{state.message}</Success>;
  if (!open || disabled) {
    return (
      <Button type="button" className="w-full" disabled={disabled} onClick={() => setOpen(true)}>
        {label}
      </Button>
    );
  }
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="itemId" value={itemId} />
      {shipping && (
        <>
          <input type="hidden" name="shipping" value="1" />
          <Input name="name" required maxLength={80} placeholder="Nom et prénom" autoComplete="name" />
          <Input name="line1" required maxLength={120} placeholder="Adresse" autoComplete="address-line1" />
          <Input name="line2" maxLength={120} placeholder="Complément (facultatif)" autoComplete="address-line2" />
          <div className="grid grid-cols-[110px_1fr] gap-2">
            <Input name="postalCode" required maxLength={12} placeholder="Code postal" autoComplete="postal-code" />
            <Input name="city" required maxLength={80} placeholder="Ville" autoComplete="address-level2" />
          </div>
          <Input name="country" maxLength={60} defaultValue="France" autoComplete="country-name" />
        </>
      )}
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <p className="rw-subtle">{pts(cost)} seront déduits de ton solde.</p>
      <SubmitButton className="w-full" disabled={disabled} pendingLabel="Échange…">
        Confirmer l’échange
      </SubmitButton>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Annuler</Button>
    </form>
  );
}

export function ProfileForm({ displayName, hidden }: { displayName: string | null; hidden: boolean }) {
  const [state, action] = useActionState(updateRewardsProfile, null);
  return (
    <form action={action} className="grid gap-3">
      <label className="grid gap-2 text-[13px] font-semibold">
        Pseudonyme (facultatif)
        <Input name="displayName" defaultValue={displayName ?? ""} maxLength={24} placeholder="Ex. Julie M." className="h-10 font-normal" />
      </label>
      {hidden && <input type="hidden" name="hide" value="on" />}
      {state && <FormAlert tone={state.ok ? "success" : "error"}>{state.ok ? state.message : state.error}</FormAlert>}
      <SubmitButton size="sm" variant="outline" className="justify-self-start" pendingLabel="Enregistrement…">
        Enregistrer
      </SubmitButton>
    </form>
  );
}

export function LinkAccountButton() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const router = useRouter();
  return (
    <div className="grid gap-2">
      <Button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await linkSwayCallAccount();
            setResult(r);
            if (r.ok) router.refresh();
          })
        }
      >
        {pending && <Loader2 className="size-4 animate-spin" />}
        Associer mon compte SwayCall
      </Button>
      {result && <FormAlert tone={result.ok ? "success" : "error"}>{result.ok ? result.message : result.error}</FormAlert>}
    </div>
  );
}
