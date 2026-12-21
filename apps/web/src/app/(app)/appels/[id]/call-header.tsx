"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Loader2, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/form-bits";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { deleteCall, updateCall } from "@/lib/actions/calls";

export function CallHeader({
  id,
  initial,
  startEditing = false,
}: {
  id: string;
  initial: { title: string; prospect_name: string; prospect_company: string };
  /** Ouvert directement en modification (lien « Renommer » de l'accueil). */
  startEditing?: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(startEditing);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();

  if (editing) {
    return (
      <form
        className="mb-8 grid gap-4 rounded-2xl border bg-card p-5 shadow-xs"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await updateCall(id, values);
            if (!r.ok) {
              setErrors(r.fieldErrors ?? {});
              toast.error(r.error);
              return;
            }
            toast.success(r.message);
            setEditing(false);
            if (startEditing) router.replace(`/appels/${id}`);
            else router.refresh();
          });
        }}
      >
        {startEditing && (
          <p className="text-[14px] text-muted-foreground">Donne un nom à ce rendez-vous pour le retrouver facilement : indique le prospect et son entreprise si tu les connais.</p>
        )}
        <Field label="Titre du rendez-vous" htmlFor="call-title" error={errors.title}>
          <Input id="call-title" autoFocus={!startEditing} className="h-11 text-[15px] font-semibold" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} />
        </Field>
        <div className="grid gap-4 @lg:grid-cols-2">
          <Field label="Prospect" htmlFor="call-prospect" optional>
            <Input id="call-prospect" autoFocus={startEditing} value={values.prospect_name} onChange={(e) => setValues({ ...values, prospect_name: e.target.value })} />
          </Field>
          <Field label="Entreprise" htmlFor="call-company" optional>
            <Input id="call-company" value={values.prospect_company} onChange={(e) => setValues({ ...values, prospect_company: e.target.value })} />
          </Field>
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <Check />} Enregistrer
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setValues(initial);
              setEditing(false);
            }}
          >
            <X /> Annuler
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[clamp(30px,3.5cqi,40px)] leading-[1.08] font-extrabold tracking-[-0.045em]">{initial.title}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          {[initial.prospect_name, initial.prospect_company].filter(Boolean).join(" · ") || "Prospect non renseigné"}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setEditing(true)}>
          <Pencil /> Modifier
        </Button>
        <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setConfirm(true)} aria-label="Supprimer l'appel">
          <Trash2 />
        </Button>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Supprimer cet appel ?"
        description="L'appel, sa transcription et ses suggestions seront définitivement supprimés."
        onConfirm={async () => {
          const r = await deleteCall(id);
          if (!r.ok) {
            toast.error(r.error);
            return true;
          }
          toast.success(r.message);
          router.push("/appels");
        }}
      />
    </div>
  );
}
