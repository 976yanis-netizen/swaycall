"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { KeyRound, LogOut, Puzzle, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { Section } from "@/components/app/page";
import { Field } from "@/components/forms/form-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatDateTime, relativeTime } from "@/lib/format";
import type { ActionResult } from "@/lib/server/action-result";
import {
  changePassword,
  deleteAccount,
  replayOnboarding,
  revokeExtensionSession,
  sendPasswordResetEmail,
  setDefaultCopilot,
  signOutEverywhere,
  updatePreferences,
  updateProfile,
} from "./actions";

function notify(result: ActionResult) {
  if (result.ok) toast.success(result.message ?? "Enregistré.");
  else toast.error(result.error);
}

export function ProfileSection({
  email,
  initial,
}: {
  email: string;
  initial: { first_name: string; last_name: string; workspace_name: string };
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  return (
    <Section title="Profil" description="Ces informations sont utilisées par ton copilote et dans ton espace.">
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await updateProfile(values);
            setErrors(r.ok ? {} : (r.fieldErrors ?? {}));
            notify(r);
          });
        }}
      >
        <div className="grid gap-4 @lg:grid-cols-2">
          <Field label="Prénom" htmlFor="first_name" error={errors.first_name}>
            <Input id="first_name" value={values.first_name} onChange={(e) => setValues({ ...values, first_name: e.target.value })} />
          </Field>
          <Field label="Nom" htmlFor="last_name" optional error={errors.last_name}>
            <Input id="last_name" value={values.last_name} onChange={(e) => setValues({ ...values, last_name: e.target.value })} />
          </Field>
        </div>
        <Field label="Entreprise ou nom de l'espace" htmlFor="workspace_name" error={errors.workspace_name}>
          <Input id="workspace_name" value={values.workspace_name} onChange={(e) => setValues({ ...values, workspace_name: e.target.value })} />
        </Field>
        <Field label="Adresse email" htmlFor="email" hint="L'adresse de connexion ne peut pas être modifiée pendant la bêta.">
          <Input id="email" value={email} disabled readOnly />
        </Field>
        <div>
          <Button type="submit" disabled={pending}>
            Enregistrer
          </Button>
        </div>
      </form>
    </Section>
  );
}

export function AccountSection({ email, providers }: { email: string; providers: string[] }) {
  const [pw, setPw] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const [confirmText, setConfirmText] = useState("");
  const hasPassword = providers.includes("email");

  return (
    <>
      <Section title="Méthodes de connexion">
        <ul className="grid gap-2">
          <li className="flex items-center justify-between rounded-xl border px-4 py-3">
            <span className="flex items-center gap-3 text-[14px] font-semibold">
              <KeyRound className="size-4 text-muted-foreground" /> Email et mot de passe
            </span>
            <span className="text-[13px] text-muted-foreground">{hasPassword ? "Activé" : "Non configuré"}</span>
          </li>
          <li className="flex items-center justify-between rounded-xl border px-4 py-3">
            <span className="flex items-center gap-3 text-[14px] font-semibold">
              <ShieldCheck className="size-4 text-muted-foreground" /> Google
            </span>
            <span className="text-[13px] text-muted-foreground">{providers.includes("google") ? "Associé" : "Non associé"}</span>
          </li>
        </ul>
        <p className="mt-3 text-[13px] text-muted-foreground">Connecté·e en tant que {email}.</p>
      </Section>

      <Section
        title={hasPassword ? "Changer de mot de passe" : "Définir un mot de passe"}
        description={hasPassword ? undefined : "Tu te connectes avec Google. Tu peux aussi définir un mot de passe."}
      >
        <form
          className="grid gap-4 sm:max-w-md"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await changePassword(pw);
              setErrors(r.ok ? {} : (r.fieldErrors ?? {}));
              notify(r);
              if (r.ok) setPw({ password: "", confirm: "" });
            });
          }}
        >
          <Field label="Nouveau mot de passe" htmlFor="new-password" error={errors.password} hint="8 caractères minimum.">
            <Input id="new-password" type="password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} />
          </Field>
          <Field label="Confirmation" htmlFor="confirm-password" error={errors.confirm}>
            <Input id="confirm-password" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending}>
              Mettre à jour
            </Button>
            <Button type="button" variant="ghost" disabled={pending} onClick={() => start(async () => notify(await sendPasswordResetEmail()))}>
              Recevoir un lien de réinitialisation
            </Button>
          </div>
        </form>
      </Section>

      <Section title="Sessions" description="Déconnecte-toi de cet appareil ou de tous tes appareils.">
        <div className="flex flex-wrap gap-2">
          <form action="/auth/deconnexion" method="post">
            <Button type="submit" variant="outline">
              <LogOut /> Se déconnecter
            </Button>
          </form>
          <form action={signOutEverywhere}>
            <Button type="submit" variant="ghost">
              Se déconnecter de tous les appareils
            </Button>
          </form>
        </div>
      </Section>

      <Section title="Supprimer mon compte" description="Toutes tes données (offres, copilotes, connaissances, appels, transcriptions et fichiers) seront définitivement supprimées." className="border-destructive/25">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive">
              <Trash2 /> Supprimer mon compte
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Supprimer définitivement ton compte ?</AlertDialogTitle>
              <AlertDialogDescription>
                Cette action est irréversible. Tape <strong>SUPPRIMER</strong> pour confirmer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} aria-label="Confirmation" placeholder="SUPPRIMER" />
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-destructive/90"
                disabled={confirmText.trim().toUpperCase() !== "SUPPRIMER" || pending}
                onClick={(e) => {
                  e.preventDefault();
                  start(async () => {
                    const r = await deleteAccount(confirmText);
                    if (r && !r.ok) toast.error(r.error);
                  });
                }}
              >
                Supprimer définitivement
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Section>
    </>
  );
}

type Prefs = {
  notify_call_completed: boolean;
  notify_transcript_ready: boolean;
  notify_knowledge_processed: boolean;
  notify_product_updates: boolean;
  hide_getting_started: boolean;
};

export function PreferencesSection({
  prefs,
  copilots,
}: {
  prefs: Prefs;
  copilots: { id: string; name: string; is_default: boolean }[];
}) {
  const [state, setState] = useState(prefs);
  const [defaultId, setDefaultId] = useState(copilots.find((c) => c.is_default)?.id ?? "none");
  const [, start] = useTransition();

  const toggle = (key: keyof Prefs, value: boolean) => {
    const previous = state;
    setState({ ...state, [key]: value });
    start(async () => {
      const r = await updatePreferences({ [key]: value });
      if (!r.ok) {
        setState(previous);
        toast.error(r.error);
      }
    });
  };

  const rows: { key: keyof Prefs; label: string; hint: string }[] = [
    { key: "notify_call_completed", label: "Appel terminé", hint: "Quand un appel est enregistré dans ton historique." },
    { key: "notify_transcript_ready", label: "Transcription disponible", hint: "Quand la transcription d'un appel est prête." },
    { key: "notify_knowledge_processed", label: "Documents importés", hint: "Quand un document est importé ou rencontre une erreur." },
    { key: "notify_product_updates", label: "Nouveautés SwayCall", hint: "Les nouvelles fonctionnalités de la bêta." },
  ];

  return (
    <>
      <Section title="Profil de copilote par défaut" description="Utilisé automatiquement quand tu démarres un appel sans préparation.">
        {copilots.length === 0 ? (
          <p className="text-[13.5px] text-muted-foreground">Tu n&apos;as pas encore de profil de copilote.</p>
        ) : (
          <Select
            value={defaultId}
            onValueChange={(v) => {
              setDefaultId(v);
              start(async () => notify(await setDefaultCopilot(v === "none" ? null : v)));
            }}
          >
            <SelectTrigger className="w-full sm:w-80" aria-label="Profil par défaut">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Aucun profil par défaut</SelectItem>
              {copilots.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Section>
      <Section title="Notifications" description="Choisis les notifications que tu veux recevoir dans ton espace.">
        <ul className="divide-y">
          {rows.map((r) => (
            <li key={r.key} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
              <div>
                <Label htmlFor={r.key} className="text-[14px] font-semibold">
                  {r.label}
                </Label>
                <p className="text-[13px] text-muted-foreground">{r.hint}</p>
              </div>
              <Switch id={r.key} checked={state[r.key]} onCheckedChange={(v) => toggle(r.key, v)} />
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Interface">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label htmlFor="getting-started" className="text-[14px] font-semibold">
              Afficher la checklist « Bien démarrer »
            </Label>
            <p className="text-[13px] text-muted-foreground">Sur la page d&apos;accueil, tant que la configuration n&apos;est pas terminée.</p>
          </div>
          <Switch id="getting-started" checked={!state.hide_getting_started} onCheckedChange={(v) => toggle("hide_getting_started", !v)} />
        </div>
      </Section>
    </>
  );
}

export function DataSection({ retention }: { retention: number | null }) {
  const [value, setValue] = useState(retention === null ? "forever" : String(retention));
  const [, start] = useTransition();
  return (
    <>
      <Section title="Conservation des transcriptions" description="Les transcriptions et suggestions plus anciennes que cette durée sont supprimées automatiquement chaque nuit.">
        <Select
          value={value}
          onValueChange={(v) => {
            setValue(v);
            start(async () =>
              notify(await updatePreferences({ transcript_retention_days: v === "forever" ? null : (Number(v) as 30 | 90 | 365) })),
            );
          }}
        >
          <SelectTrigger className="w-full sm:w-80" aria-label="Durée de conservation">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="forever">Jusqu&apos;à ce que je les supprime</SelectItem>
            <SelectItem value="30">30 jours</SelectItem>
            <SelectItem value="90">90 jours</SelectItem>
            <SelectItem value="365">1 an</SelectItem>
          </SelectContent>
        </Select>
      </Section>
      <Section title="Ce que SwayCall conserve">
        <ul className="grid gap-2.5 text-[13.5px] leading-relaxed text-muted-foreground">
          <li>
            <strong className="text-foreground">Aucun enregistrement audio.</strong> Le son est transcrit en direct puis immédiatement oublié.
          </li>
          <li>
            <strong className="text-foreground">Les transcriptions et suggestions</strong> de tes appels, visibles uniquement par toi.
          </li>
          <li>
            <strong className="text-foreground">Tes documents</strong>, stockés dans un espace privé accessible uniquement depuis ton compte.
          </li>
          <li>Tu peux supprimer un appel à tout moment depuis son détail, ou supprimer ton compte et toutes tes données.</li>
        </ul>
      </Section>
    </>
  );
}

export function ExtensionSessionsSection({
  sessions,
}: {
  sessions: { id: string; label: string; created_at: string; last_used_at: string | null; revoked_at: string | null; refresh_expires_at: string }[];
}) {
  const [pending, start] = useTransition();
  const active = sessions.filter((s) => !s.revoked_at && new Date(s.refresh_expires_at) > new Date());
  return (
    <Section title="Extensions associées" description="Chaque association donne à l'extension un accès limité à ton espace. Tu peux la révoquer à tout moment.">
      {active.length === 0 ? (
        <p className="text-[13.5px] text-muted-foreground">Aucune extension n&apos;est associée à ton compte.</p>
      ) : (
        <ul className="grid gap-2">
          {active.map((s) => (
            <li key={s.id} className="flex items-center gap-4 rounded-xl border px-4 py-3">
              <Puzzle className="size-4 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold">{s.label}</p>
                <p className="text-[12.5px] text-muted-foreground">
                  Associée le {formatDateTime(s.created_at)}
                  {s.last_used_at && ` · utilisée ${relativeTime(s.last_used_at)}`}
                </p>
              </div>
              <Button variant="outline" size="sm" disabled={pending} onClick={() => start(async () => notify(await revokeExtensionSession(s.id)))}>
                Révoquer
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** Visible seulement en local (`next dev`) : permet de revoir l'onboarding sans créer de compte. */
export function DevOnboardingSection() {
  const [pending, start] = useTransition();
  return (
    <Section
      title="Revoir l'onboarding"
      description="Outil de développement, visible uniquement sur ta version locale. Tes réponses et tes données sont conservées."
      className="border-dashed"
    >
      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await replayOnboarding();
            // En cas de succès, l'action redirige vers /onboarding.
            if (r && !r.ok) toast.error(r.error);
          })
        }
      >
        <RotateCcw /> Revoir l&apos;onboarding
      </Button>
    </Section>
  );
}
