"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  KNOWLEDGE_ALLOWED_MIME,
  KNOWLEDGE_MAX_FILE_BYTES,
  knowledgeMetaSchema,
  knowledgeTextSchema,
  knowledgeUrlSchema,
  optionalText,
  requiredText,
  uuidOrNull,
} from "@swaycall/shared";
import { getActionContext } from "@/lib/server/session";
import { GENERIC_ERROR, UNAUTHENTICATED, fail, invalid, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";

const idSchema = z.uuid();
type Ctx = NonNullable<Awaited<ReturnType<typeof getActionContext>>>;

async function linkCopilots(ctx: Ctx, sourceId: string, copilotIds: string[]) {
  const del = await ctx.supabase.from("copilot_profile_knowledge").delete().eq("knowledge_source_id", sourceId);
  if (del.error) throw del.error;
  if (copilotIds.length) {
    const { error } = await ctx.supabase.from("copilot_profile_knowledge").insert(
      copilotIds.map((copilot_profile_id) => ({ copilot_profile_id, knowledge_source_id: sourceId, workspace_id: ctx.workspaceId })),
    );
    if (error) throw error;
  }
}

export async function createKnowledgeText(values: z.input<typeof knowledgeTextSchema>): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = knowledgeTextSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { copilot_profile_ids, ...row } = parsed.data;
  try {
    const { data, error } = await ctx.supabase
      .from("knowledge_sources")
      .insert({ ...row, workspace_id: ctx.workspaceId, status: "saved" })
      .select("id")
      .single();
    if (error) throw error;
    await linkCopilots(ctx, data.id, copilot_profile_ids);
    revalidatePath("/connaissances");
    return { ok: true, data: { id: data.id }, message: "Source ajoutée." };
  } catch (e) {
    logError("knowledge.create-text", e);
    return GENERIC_ERROR;
  }
}

export async function createKnowledgeUrl(values: z.input<typeof knowledgeUrlSchema>): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = knowledgeUrlSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { copilot_profile_ids, ...row } = parsed.data;
  try {
    const { data, error } = await ctx.supabase
      .from("knowledge_sources")
      .insert({ ...row, url: row.url!, kind: "url", workspace_id: ctx.workspaceId, status: "saved" })
      .select("id")
      .single();
    if (error) throw error;
    await linkCopilots(ctx, data.id, copilot_profile_ids);
    revalidatePath("/connaissances");
    return { ok: true, data: { id: data.id }, message: "Lien ajouté." };
  } catch (e) {
    logError("knowledge.create-url", e);
    return GENERIC_ERROR;
  }
}

const fileSchema = z.object({
  id: z.uuid(),
  title: requiredText(200),
  category: optionalText(80),
  file_name: z.string().min(1).max(255),
  mime_type: z.enum(KNOWLEDGE_ALLOWED_MIME),
  size_bytes: z.number().int().min(1).max(KNOWLEDGE_MAX_FILE_BYTES),
  storage_path: z.string().max(600),
  offer_id: uuidOrNull,
});

/** Enregistre un fichier déjà téléversé dans le stockage privé (par le navigateur, sous RLS). */
export async function registerKnowledgeFile(values: z.input<typeof fileSchema>): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = fileSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  const prefix = `${ctx.workspaceId}/${v.id}/`;
  if (!v.storage_path.startsWith(prefix) || v.storage_path.slice(prefix.length).includes("/")) return fail("Chemin de fichier invalide.");

  // Vérifie que le fichier existe réellement dans l'espace de l'utilisateur.
  const { data: listed, error: listError } = await ctx.supabase.storage.from("knowledge").list(`${ctx.workspaceId}/${v.id}`);
  if (listError || !listed?.some((f) => `${prefix}${f.name}` === v.storage_path)) return fail("Le fichier n'a pas été téléversé correctement.");

  const { data, error } = await ctx.supabase
    .from("knowledge_sources")
    .insert({
      id: v.id,
      workspace_id: ctx.workspaceId,
      kind: "file",
      title: v.title,
      category: v.category,
      file_name: v.file_name,
      mime_type: v.mime_type,
      size_bytes: v.size_bytes,
      storage_path: v.storage_path,
      offer_id: v.offer_id,
      // Le contenu n'est pas encore extrait : statut "enregistré", pas "traité".
      status: "saved",
    })
    .select("id")
    .single();
  if (error) {
    logError("knowledge.register-file", error);
    await ctx.supabase.storage.from("knowledge").remove([v.storage_path]);
    return GENERIC_ERROR;
  }
  revalidatePath("/connaissances");
  return { ok: true, data: { id: data.id }, message: "Document importé." };
}

export async function getKnowledgeSource(id: string) {
  const ctx = await getActionContext();
  if (!ctx || !idSchema.safeParse(id).success) return null;
  const { data } = await ctx.supabase
    .from("knowledge_sources")
    .select("id, title, kind, category, content, url, file_name, offer_id, copilot_profile_knowledge(copilot_profile_id)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return { ...data, copilot_profile_ids: data.copilot_profile_knowledge.map((c) => c.copilot_profile_id) };
}

export async function updateKnowledgeSource(id: string, values: z.input<typeof knowledgeMetaSchema>): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Source introuvable.");
  const parsed = knowledgeMetaSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { copilot_profile_ids, content, ...row } = parsed.data;
  try {
    const { data: current } = await ctx.supabase.from("knowledge_sources").select("kind").eq("id", id).single();
    if (!current) return fail("Source introuvable.");
    const textual = current.kind !== "file" && current.kind !== "url";
    if (textual && !content) return fail("Le contenu ne peut pas être vide.", { content: "Ajoute un contenu." });
    // Modifier le contenu remet la source à l'état "enregistrée" (à retraiter par l'IA).
    const update = textual ? { ...row, content, status: "saved" as const, processed_at: null } : row;
    const { error } = await ctx.supabase.from("knowledge_sources").update(update).eq("id", id);
    if (error) throw error;
    await linkCopilots(ctx, id, copilot_profile_ids);
  } catch (e) {
    logError("knowledge.update", e);
    return GENERIC_ERROR;
  }
  revalidatePath("/connaissances");
  return { ok: true, message: "Source mise à jour." };
}

export async function deleteKnowledgeSource(id: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Source introuvable.");
  const { data: src } = await ctx.supabase.from("knowledge_sources").select("storage_path").eq("id", id).maybeSingle();
  if (!src) return fail("Source introuvable.");
  if (src.storage_path) {
    const { error } = await ctx.supabase.storage.from("knowledge").remove([src.storage_path]);
    if (error) {
      logError("knowledge.delete-file", error);
      return GENERIC_ERROR;
    }
  }
  const { error } = await ctx.supabase.from("knowledge_sources").delete().eq("id", id);
  if (error) {
    logError("knowledge.delete", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/connaissances");
  return { ok: true, message: "Source supprimée." };
}

/** Lien de téléchargement temporaire (60 s) vers un document privé. */
export async function getKnowledgeDownloadUrl(id: string): Promise<ActionResult<{ url: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Document introuvable.");
  const { data: src } = await ctx.supabase.from("knowledge_sources").select("storage_path, file_name").eq("id", id).maybeSingle();
  if (!src?.storage_path) return fail("Document introuvable.");
  const { data, error } = await ctx.supabase.storage.from("knowledge").createSignedUrl(src.storage_path, 60, { download: src.file_name ?? true });
  if (error || !data) return fail("Téléchargement impossible pour le moment.");
  return { ok: true, data: { url: data.signedUrl } };
}
