"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Handshake, Loader2, Plus, Presentation, Search, Scale, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { COPILOT_TEMPLATES } from "@swaycall/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createCopilotFromTemplate } from "@/lib/actions/copilots";

const ICONS = { closing: Handshake, discovery: Search, negotiation: Scale, demo: Presentation, custom: Wand2 } as const;

export function NewCopilotDialog({ label = "Nouveau profil" }: { label?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [, start] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="page">
          <Plus /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nouveau profil de copilote</DialogTitle>
          <DialogDescription>Choisis un point de départ. Tout reste modifiable.</DialogDescription>
        </DialogHeader>
        <ul className="grid gap-2">
          {COPILOT_TEMPLATES.map((t) => {
            const Icon = ICONS[t.key];
            return (
              <li key={t.key}>
                <button
                  type="button"
                  disabled={pendingKey !== null}
                  onClick={() => {
                    setPendingKey(t.key);
                    start(async () => {
                      const r = await createCopilotFromTemplate(t.key);
                      if (!r.ok) {
                        toast.error(r.error);
                        setPendingKey(null);
                        return;
                      }
                      router.push(`/copilote/${r.data!.id}`);
                    });
                  }}
                  className="flex w-full items-center gap-3.5 rounded-xl border bg-card p-3.5 text-left transition-colors outline-none hover:border-brand-300 hover:bg-brand-50/40 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    {pendingKey === t.key ? <Loader2 className="size-5 animate-spin" /> : <Icon className="size-5" />}
                  </span>
                  <span>
                    <span className="block text-[14px] font-bold">{t.name}</span>
                    <span className="block text-[13px] text-muted-foreground">{t.description}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
