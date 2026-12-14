"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  Download,
  ExternalLink,
  FileText,
  Link2,
  Loader2,
  MessageSquareWarning,
  MoreHorizontal,
  NotebookPen,
  Pencil,
  ScrollText,
  Search,
  Star,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { KNOWLEDGE_KINDS, KNOWLEDGE_STATUS_LABELS } from "@swaycall/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Field } from "@/components/forms/form-bits";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { deleteKnowledgeSource, getKnowledgeDownloadUrl, getKnowledgeSource, updateKnowledgeSource } from "@/lib/actions/knowledge";
import { SharedMetaFields, type KnowledgeOptions } from "./add-source-dialog";

type Source = {
  id: string;
  title: string;
  kind: string;
  category: string | null;
  status: string;
  file_name: string | null;
  size_bytes: number | null;
  url: string | null;
  updated_at: string;
  offers: { name: string } | null;
};

const KIND_ICONS: Record<string, LucideIcon> = {
  file: FileText,
  url: Link2,
  script: ScrollText,
  objection: MessageSquareWarning,
  testimonial: Star,
  note: NotebookPen,
};

export function KnowledgeList({ sources, filtered, ...options }: KnowledgeOptions & { sources: Source[]; filtered: boolean }) {
  const [editing, setEditing] = useState<string | null>(null);
  if (sources.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card/60 px-6 py-12 text-center">
        <Search className="size-6 text-muted-foreground" />
        <p className="mt-3 text-[15px] font-bold">Aucun résultat</p>
        <p className="mt-1 text-sm text-muted-foreground">{filtered ? "Essaie d'autres mots-clés ou retire un filtre." : "Aucune source."}</p>
      </div>
    );
  }
  return (
    <>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
        {sources.map((s) => (
          <Row key={s.id} source={s} onEdit={() => setEditing(s.id)} />
        ))}
      </ul>
      <EditSheet id={editing} onClose={() => setEditing(null)} options={options} />
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const info = KNOWLEDGE_STATUS_LABELS[status] ?? KNOWLEDGE_STATUS_LABELS.saved!;
  const processed = status === "processed";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] font-bold whitespace-nowrap",
            processed && "bg-success/10 text-success",
            status === "error" && "bg-destructive/10 text-destructive",
            !processed && status !== "error" && "bg-secondary text-muted-foreground",
          )}
          tabIndex={0}
        >
          <span className={cn("size-1.5 rounded-full", processed ? "bg-success" : status === "error" ? "bg-destructive" : "bg-muted-foreground/50")} />
          {info.label}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{info.hint}</TooltipContent>
    </Tooltip>
  );
}

function Row({ source: s, onEdit }: { source: Source; onEdit: () => void }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [, start] = useTransition();
  const Icon = KIND_ICONS[s.kind] ?? FileText;
  const kindLabel = KNOWLEDGE_KINDS.find((k) => k.value === s.kind)?.label ?? s.kind;

  const download = () =>
    start(async () => {
      const r = await getKnowledgeDownloadUrl(s.id);
      if (r.ok) window.location.href = r.data!.url;
      else toast.error(r.error);
    });

  return (
    <li className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-secondary/40">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <Icon className="size-[18px]" />
      </span>
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left outline-none focus-visible:underline">
        <span className="block truncate text-[14px] font-semibold">{s.title}</span>
        <span className="flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted-foreground">
          <span>{kindLabel}</span>
          {s.category && (
            <>
              <span aria-hidden>·</span>
              <span>{s.category}</span>
            </>
          )}
          {s.offers?.name && (
            <>
              <span aria-hidden>·</span>
              <span>Offre : {s.offers.name}</span>
            </>
          )}
          {s.size_bytes ? (
            <>
              <span aria-hidden>·</span>
              <span>{(s.size_bytes / 1024 / 1024).toFixed(1)} Mo</span>
            </>
          ) : null}
          <span aria-hidden>·</span>
          <span>{relativeTime(s.updated_at)}</span>
        </span>
      </button>
      <StatusBadge status={s.status} />
      <DropdownMenu>
        <DropdownMenuTrigger className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" aria-label={`Actions pour ${s.title}`}>
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil /> {s.kind === "file" || s.kind === "url" ? "Renommer et organiser" : "Modifier"}
          </DropdownMenuItem>
          {s.kind === "file" && (
            <DropdownMenuItem onSelect={download}>
              <Download /> Télécharger
            </DropdownMenuItem>
          )}
          {s.kind === "url" && s.url && (
            <DropdownMenuItem asChild>
              <a href={s.url} target="_blank" rel="noreferrer noopener">
                <ExternalLink /> Ouvrir le lien
              </a>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
            <Trash2 /> Supprimer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Supprimer cette source ?"
        description={<>« {s.title} » sera supprimée définitivement{s.kind === "file" ? ", fichier compris" : ""}.</>}
        onConfirm={async () => {
          const r = await deleteKnowledgeSource(s.id);
          if (!r.ok) {
            toast.error(r.error);
            return true;
          }
          toast.success(r.message);
          router.refresh();
        }}
      />
    </li>
  );
}

function EditSheet({ id, onClose, options }: { id: string | null; onClose: () => void; options: KnowledgeOptions }) {
  const router = useRouter();
  const [loaded, setLoaded] = useState<{ id: string; kind: string; file_name: string | null; url: string | null } | null>(null);
  const [values, setValues] = useState({ title: "", content: "", category: "", offer_id: "", copilot_profile_ids: [] as string[] });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, startLoad] = useTransition();
  const [saving, startSave] = useTransition();
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoaded(null);
    setErrors({});
    startLoad(async () => {
      const src = await getKnowledgeSource(id);
      if (cancelled) return;
      if (!src) {
        toast.error("Source introuvable.");
        onClose();
        return;
      }
      setLoaded({ id: src.id, kind: src.kind, file_name: src.file_name, url: src.url });
      setValues({
        title: src.title,
        content: src.content ?? "",
        category: src.category ?? "",
        offer_id: src.offer_id ?? "",
        copilot_profile_ids: src.copilot_profile_ids,
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const textual = loaded && loaded.kind !== "file" && loaded.kind !== "url";

  return (
    <Sheet open={Boolean(id)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{textual ? "Modifier la source" : "Renommer et organiser"}</SheetTitle>
          <SheetDescription>
            {loaded?.kind === "file"
              ? `Fichier : ${loaded.file_name}. Le contenu d'un document importé ne se modifie pas ici.`
              : loaded?.kind === "url"
                ? `Lien : ${loaded.url}`
                : "Modifier le contenu remet la source à l'état « enregistrée »."}
          </SheetDescription>
        </SheetHeader>
        {loading || !loaded ? (
          <div className="grid place-items-center py-20">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <form
            id="edit-source"
            className="grid gap-4 px-4"
            onSubmit={(e) => {
              e.preventDefault();
              startSave(async () => {
                const r = await updateKnowledgeSource(loaded.id, values);
                if (!r.ok) {
                  setErrors(r.fieldErrors ?? {});
                  toast.error(r.error);
                  return;
                }
                toast.success(r.message);
                onClose();
                router.refresh();
              });
            }}
          >
            <Field label="Titre" htmlFor="e-title" error={errors.title}>
              <Input id="e-title" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} />
            </Field>
            {textual && (
              <Field label="Contenu" htmlFor="e-content" error={errors.content}>
                <Textarea id="e-content" rows={10} value={values.content} onChange={(e) => setValues({ ...values, content: e.target.value })} />
              </Field>
            )}
            <SharedMetaFields values={values} set={(k, v) => setValues((s) => ({ ...s, [k]: v }))} errors={errors} options={options} />
          </form>
        )}
        <SheetFooter>
          <Button type="submit" form="edit-source" disabled={saving || !loaded}>
            {saving && <Loader2 className="animate-spin" />}
            Enregistrer
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
