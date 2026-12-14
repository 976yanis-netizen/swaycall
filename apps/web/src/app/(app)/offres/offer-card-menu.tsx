"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { deleteOffer, duplicateOffer } from "@/lib/actions/offers";

export function OfferCardMenu({ id, name, redirectAfterDelete }: { id: string; name: string; redirectAfterDelete?: string }) {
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
          <DropdownMenuItem onSelect={() => router.push(`/offres/${id}`)}>
            <Pencil /> Modifier
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              start(async () => {
                const r = await duplicateOffer(id);
                if (r.ok) {
                  toast.success(r.message);
                  router.push(`/offres/${r.data!.id}`);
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
        title="Supprimer cette offre ?"
        description={
          <>
            « {name} » sera supprimée. Les appels et préparations associés seront conservés, sans lien vers cette offre.
          </>
        }
        onConfirm={async () => {
          const r = await deleteOffer(id);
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
