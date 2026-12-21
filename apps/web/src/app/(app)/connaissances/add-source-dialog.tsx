"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { FileUp, Link2, Loader2, Plus, Type, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { KNOWLEDGE_ALLOWED_MIME, KNOWLEDGE_KINDS, KNOWLEDGE_MAX_FILE_BYTES } from "@swaycall/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/forms/form-bits";
import { CheckList } from "@/components/forms/check-list";
import { createClient } from "@/lib/supabase/client";
import { createKnowledgeText, createKnowledgeUrl, registerKnowledgeFile } from "@/lib/actions/knowledge";

export interface KnowledgeOptions {
  offers: { id: string; name: string }[];
  copilots: { id: string; name: string }[];
  categories: string[];
  workspaceId: string;
}

const TEXT_KINDS = KNOWLEDGE_KINDS.filter((k) => k.textual);

export function SharedMetaFields({
  values,
  set,
  errors,
  options,
  withCopilots = true,
}: {
  values: { category: string; offer_id: string; copilot_profile_ids: string[] };
  set: (k: "category" | "offer_id" | "copilot_profile_ids", v: string | string[]) => void;
  errors: Record<string, string>;
  options: KnowledgeOptions;
  withCopilots?: boolean;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Catégorie" htmlFor="category" optional error={errors.category}>
          <Input id="category" list="knowledge-categories" placeholder="Ex. Scripts, Témoignages…" value={values.category} onChange={(e) => set("category", e.target.value)} />
          <datalist id="knowledge-categories">
            {options.categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Offre associée" htmlFor="offer_id" optional>
          <Select value={values.offer_id || "none"} onValueChange={(v) => set("offer_id", v === "none" ? "" : v)}>
            <SelectTrigger id="offer_id" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Aucune</SelectItem>
              {options.offers.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      {withCopilots && options.copilots.length > 0 && (
        <Field label="Profils de copilote concernés" optional>
          <CheckList
            label="Profils de copilote"
            items={options.copilots.map((c) => ({ id: c.id, label: c.name }))}
            selected={values.copilot_profile_ids}
            onChange={(ids) => set("copilot_profile_ids", ids)}
            empty={null}
          />
        </Field>
      )}
    </>
  );
}

const sanitizeFileName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(-120) || "document";

export function AddSourceDialog({ label = "Ajouter une source", ...options }: KnowledgeOptions & { label?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"text" | "file" | "url">("text");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const [meta, setMeta] = useState({ category: "", offer_id: "", copilot_profile_ids: [] as string[] });
  const [text, setText] = useState({ title: "", kind: "note", content: "" });
  const [url, setUrl] = useState({ title: "", url: "" });
  const [file, setFile] = useState<File | null>(null);
  const [fileTitle, setFileTitle] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setErrors({});
    setMeta({ category: "", offer_id: "", copilot_profile_ids: [] });
    setText({ title: "", kind: "note", content: "" });
    setUrl({ title: "", url: "" });
    setFile(null);
    setFileTitle("");
  };

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    if (!(KNOWLEDGE_ALLOWED_MIME as readonly string[]).includes(f.type)) {
      setErrors({ file: "Format non pris en charge. Utilise un PDF, un document Word, PowerPoint, ou un fichier texte." });
      return;
    }
    if (f.size > KNOWLEDGE_MAX_FILE_BYTES) {
      setErrors({ file: "Ce fichier dépasse 20 Mo." });
      return;
    }
    setErrors({});
    setFile(f);
    if (!fileTitle) setFileTitle(f.name.replace(/\.[^.]+$/, ""));
  };

  const done = (message: string) => {
    toast.success(message);
    setOpen(false);
    reset();
    router.refresh();
  };

  const submit = () =>
    start(async () => {
      setErrors({});
      if (tab === "text") {
        const r = await createKnowledgeText({ ...text, ...meta, kind: text.kind as never });
        if (!r.ok) return setErrors(r.fieldErrors ?? { form: r.error });
        return done("Source ajoutée.");
      }
      if (tab === "url") {
        const r = await createKnowledgeUrl({ ...url, ...meta });
        if (!r.ok) return setErrors(r.fieldErrors ?? { form: r.error });
        return done("Lien ajouté.");
      }
      if (!file) return setErrors({ file: "Choisis un fichier." });
      if (!fileTitle.trim()) return setErrors({ title: "Donne un titre à ce document." });
      const id = crypto.randomUUID();
      const path = `${options.workspaceId}/${id}/${sanitizeFileName(file.name)}`;
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage.from("knowledge").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) return setErrors({ file: "Le téléversement a échoué. Réessaie." });
      const r = await registerKnowledgeFile({
        id,
        title: fileTitle,
        category: meta.category,
        file_name: file.name.slice(0, 255),
        mime_type: file.type as never,
        size_bytes: file.size,
        storage_path: path,
        offer_id: meta.offer_id,
      });
      if (!r.ok) return setErrors(r.fieldErrors ?? { form: r.error });
      done("Document importé.");
    });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="page">
          <Plus /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ajouter une source</DialogTitle>
          <DialogDescription>Du texte, un document ou un lien. Tu pourras le modifier ensuite.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="text">
                <Type /> Texte
              </TabsTrigger>
              <TabsTrigger value="file">
                <FileUp /> Document
              </TabsTrigger>
              <TabsTrigger value="url">
                <Link2 /> Lien
              </TabsTrigger>
            </TabsList>
            <TabsContent value="text" className="mt-4 grid gap-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
                <Field label="Titre" htmlFor="k-title" error={errors.title}>
                  <Input id="k-title" value={text.title} onChange={(e) => setText({ ...text, title: e.target.value })} />
                </Field>
                <Field label="Type" htmlFor="k-kind">
                  <Select value={text.kind} onValueChange={(v) => setText({ ...text, kind: v })}>
                    <SelectTrigger id="k-kind" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TEXT_KINDS.map((k) => (
                        <SelectItem key={k.value} value={k.value}>
                          {k.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Field label="Contenu" htmlFor="k-content" error={errors.content}>
                <Textarea id="k-content" rows={8} value={text.content} onChange={(e) => setText({ ...text, content: e.target.value })} placeholder="Colle ou écris ton contenu ici." />
              </Field>
            </TabsContent>
            <TabsContent value="file" className="mt-4 grid gap-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  pickFile(e.dataTransfer.files[0]);
                }}
                className={`flex flex-col items-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${dragOver ? "border-brand-400 bg-brand-50" : "border-border"}`}
              >
                <UploadCloud className="size-8 text-brand-500" />
                {file ? (
                  <p className="mt-3 text-[14px] font-semibold">
                    {file.name} <span className="font-medium text-muted-foreground">({(file.size / 1024 / 1024).toFixed(1)} Mo)</span>
                  </p>
                ) : (
                  <p className="mt-3 text-[14px] font-semibold">Glisse ton fichier ici</p>
                )}
                <p className="mt-1 text-[13px] text-muted-foreground">PDF, Word, PowerPoint, texte ou Markdown · 20 Mo maximum</p>
                <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => inputRef.current?.click()}>
                  {file ? "Choisir un autre fichier" : "Parcourir"}
                </Button>
                <input ref={inputRef} type="file" className="sr-only" accept={KNOWLEDGE_ALLOWED_MIME.join(",")} onChange={(e) => pickFile(e.target.files?.[0])} aria-label="Fichier à importer" />
                {errors.file && <p className="mt-3 text-[13px] font-medium text-destructive">{errors.file}</p>}
              </div>
              <Field label="Titre" htmlFor="f-title" error={errors.title}>
                <Input id="f-title" value={fileTitle} onChange={(e) => setFileTitle(e.target.value)} />
              </Field>
            </TabsContent>
            <TabsContent value="url" className="mt-4 grid gap-4">
              <Field label="Adresse" htmlFor="u-url" error={errors.url}>
                <Input id="u-url" inputMode="url" placeholder="https://…" value={url.url} onChange={(e) => setUrl({ ...url, url: e.target.value })} />
              </Field>
              <Field label="Titre" htmlFor="u-title" error={errors.title}>
                <Input id="u-title" value={url.title} onChange={(e) => setUrl({ ...url, title: e.target.value })} />
              </Field>
              <p className="text-[13px] text-muted-foreground">Le lien est enregistré. L&apos;analyse automatique de son contenu n&apos;est pas encore disponible.</p>
            </TabsContent>
          </Tabs>
          <SharedMetaFields values={meta} set={(k, v) => setMeta((m) => ({ ...m, [k]: v }))} errors={errors} options={options} withCopilots={tab !== "file"} />
          {errors.form && <p className="text-[13px] font-medium text-destructive">{errors.form}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              Annuler
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              {tab === "file" ? "Importer" : "Ajouter"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
