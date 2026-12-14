"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, MoreHorizontal, Pencil, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { deleteCopilot, duplicateCopilot, makeDefaultCopilot } from "@/lib/actions/copilots";

export function CopilotCardMenu({ id, name, isDefault, redirectAfterDelete }: { id: string; name: string; isDefault: boolean; redirectAfterDelete?: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [, start] = useTransition();
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="relative z-10 grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" aria-label={`Actions pour ${name}`}>
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => router.push(`/copilote/${id}`)}>
            <Pencil /> Modifier
          </DropdownMenuItem>
          {!isDefault && (
            <DropdownMenuItem
              onSelect={() =>
                start(async () => {
                  const r = await makeDefaultCopilot(id);
                  if (r.ok) {
                    toast.success(r.message);
                    router.refresh();
                  } else toast.error(r.error);
                })
              }
            >
              <Star /> Définir par défaut
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onSelect={() =>
              start(async () => {
                const r = await duplicateCopilot(id);
                if (r.ok) {
                  toast.success(r.message);
                  router.push(`/copilote/${r.data!.id}`);
                } else toast.error(r.error);
              })
            }
          >
            <Copy /> Dupliquer
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
            <Trash2 /> Supprimer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Supprimer ce profil ?"
        description={<>« {name} » sera supprimé. Tes appels passés restent dans ton historique.</>}
        onConfirm={async () => {
          const r = await deleteCopilot(id);
          if (!r.ok) {
            toast.error(r.error);
            return true;
          }
          toast.success(r.message);
          if (redirectAfterDelete) router.push(redirectAfterDelete);
          router.refresh();
        }}
      />
    </>
  );
}
