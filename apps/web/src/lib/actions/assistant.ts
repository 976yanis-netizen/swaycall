"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  ASSISTANT_ACTION_PAYLOAD_SCHEMAS,
  assistantMessageInputSchema,
  type AssistantAction,
  type AssistantConversationSummary,
  type AssistantMessage,
} from "@swaycall/shared";
import { getActionContext } from "@/lib/server/session";
import { GENERIC_ERROR, UNAUTHENTICATED, fail, invalid, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";
import { rateLimit } from "@/lib/server/rate-limit";
import { serverEnv } from "@/lib/server/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAssistantEngine, loadAssistantContext } from "@/lib/server/assistant";
import { createPreparation } from "@/lib/actions/preparations";
import { createOffer } from "@/lib/actions/offers";
import { createKnowledgeText } from "@/lib/actions/knowledge";

const idSchema = z.uuid();

type MessageRow = { id: string; role: string; content: string; actions: unknown; engine: string | null; created_at: string };
const toMessage = (m: MessageRow): AssistantMessage => ({
  id: m.id,
  role: m.role === "user" ? "user" : "assistant",
  content: m.content,
  actions: Array.isArray(m.actions) ? (m.actions as AssistantAction[]) : [],
  engine: m.engine === "openai" || m.engine === "demo" ? m.engine : null,
  createdAt: m.created_at,
});

export async function listAssistantConversations(): Promise<ActionResult<AssistantConversationSummary[]>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const { data, error } = await ctx.supabase
    .from("assistant_conversations")
    .select("id, title, updated_at")
    .eq("user_id", ctx.user.id)
    .order("updated_at", { ascending: false })
    .limit(30);
  if (error) {
    logError("assistant.list", error);
    return GENERIC_ERROR;
  }
  return { ok: true, data: data.map((c) => ({ id: c.id, title: c.title, updatedAt: c.updated_at })) };
}

export async function getAssistantConversation(id: string): Promise<ActionResult<AssistantMessage[]>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Conversation introuvable.");
  const { data, error } = await ctx.supabase
    .from("assistant_messages")
    .select("id, role, content, actions, engine, created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) {
    logError("assistant.get", error);
    return GENERIC_ERROR;
  }
  return { ok: true, data: data.map(toMessage) };
}

export async function deleteAssistantConversation(id: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Conversation introuvable.");
  const { error } = await ctx.supabase.from("assistant_conversations").delete().eq("id", id);
  if (error) {
    logError("assistant.delete", error);
    return GENERIC_ERROR;
  }
  return { ok: true };
}

/** Envoie une question à l'assistant et enregistre la question et la réponse. */
export async function sendAssistantMessage(
  values: z.input<typeof assistantMessageInputSchema>,
): Promise<ActionResult<{ conversationId: string; userMessage: AssistantMessage; reply: AssistantMessage }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = assistantMessageInputSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { content, page } = parsed.data;

  if (!(await rateLimit(`assistant:${ctx.user.id}`, 20, 300))) {
    return fail("Tu envoies beaucoup de messages. Patiente quelques minutes avant de continuer.");
  }
  const admin = createAdminClient();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await admin
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ctx.user.id)
    .eq("kind", "assistant")
    .gte("created_at", since);
  if ((count ?? 0) >= serverEnv.maxDailyAssistantMessages) {
    return fail("Tu as atteint la limite quotidienne de l'assistant. Elle se renouvelle dans les 24 heures.");
  }

  try {
    // Conversation : existante (vérifiée par RLS) ou nouvelle, titrée par la première question.
    let conversationId = parsed.data.conversationId;
    const isNew = !conversationId;
    if (conversationId) {
      const { data } = await ctx.supabase.from("assistant_conversations").select("id").eq("id", conversationId).maybeSingle();
      if (!data) return fail("Conversation introuvable.");
    } else {
      const title = content.replace(/\s+/g, " ").slice(0, 80);
      const { data, error } = await ctx.supabase
        .from("assistant_conversations")
        .insert({ workspace_id: ctx.workspaceId, user_id: ctx.user.id, title })
        .select("id")
        .single();
      if (error) throw error;
      conversationId = data.id;
    }

    const { data: historyRows } = await ctx.supabase
      .from("assistant_messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(12);
    const history = (historyRows ?? []).reverse().map((m) => ({ role: m.role === "user" ? ("user" as const) : ("assistant" as const), content: m.content }));

    const { data: userRow, error: userErr } = await ctx.supabase
      .from("assistant_messages")
      .insert({ conversation_id: conversationId, workspace_id: ctx.workspaceId, user_id: ctx.user.id, role: "user", content })
      .select("id, role, content, actions, engine, created_at")
      .single();
    if (userErr) throw userErr;

    const engine = getAssistantEngine();
    const context = await loadAssistantContext(ctx.supabase, { userId: ctx.user.id, page });
    let reply;
    try {
      reply = await engine.reply({ message: content, history, context });
    } catch (e) {
      logError("assistant.engine", e, { engine: engine.id });
      // Pas de question orpheline : l'utilisateur la retrouve dans le champ de saisie.
      if (isNew) await ctx.supabase.from("assistant_conversations").delete().eq("id", conversationId);
      else await ctx.supabase.from("assistant_messages").delete().eq("id", userRow.id);
      return fail("L'assistant n'a pas pu répondre pour le moment. Réessaie dans un instant.");
    }
    await admin.from("ai_usage").insert({ user_id: ctx.user.id, kind: "assistant" });

    const actions: AssistantAction[] = reply.actions.map((a) => ({ ...a, id: crypto.randomUUID(), status: "proposed", resultId: null }));
    const { data: replyRow, error: replyErr } = await ctx.supabase
      .from("assistant_messages")
      .insert({
        conversation_id: conversationId,
        workspace_id: ctx.workspaceId,
        user_id: ctx.user.id,
        role: "assistant",
        content: reply.content,
        actions: actions as unknown as never,
        engine: engine.id,
      })
      .select("id, role, content, actions, engine, created_at")
      .single();
    if (replyErr) throw replyErr;
    // Remonte la conversation dans « Récents ».
    await ctx.supabase.from("assistant_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);

    return { ok: true, data: { conversationId, userMessage: toMessage(userRow), reply: toMessage(replyRow) } };
  } catch (e) {
    logError("assistant.send", e);
    return GENERIC_ERROR;
  }
}

/**
 * Exécute une action proposée, uniquement après clic de l'utilisateur.
 * Le contenu est revalidé ici : il provient d'un modèle et n'est pas fiable.
 */
export async function runAssistantAction(
  messageId: string,
  actionId: string,
  decision: "confirm" | "dismiss" = "confirm",
): Promise<ActionResult<{ action: AssistantAction; href: string | null }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(messageId).success || !idSchema.safeParse(actionId).success) return fail("Action introuvable.");
  const { data: message } = await ctx.supabase
    .from("assistant_messages")
    .select("id, actions")
    .eq("id", messageId)
    .eq("role", "assistant")
    .maybeSingle();
  const actions = Array.isArray(message?.actions) ? (message.actions as unknown as AssistantAction[]) : [];
  const action = actions.find((a) => a.id === actionId);
  if (!message || !action) return fail("Action introuvable.");
  if (action.status !== "proposed") return fail(action.status === "done" ? "Cette action a déjà été faite." : "Cette action a été ignorée.");

  let resultId: string | null = null;
  let href: string | null = null;
  if (decision === "confirm") {
    const schema = ASSISTANT_ACTION_PAYLOAD_SCHEMAS[action.type];
    if (!schema || !schema.safeParse(action.payload).success) return fail("Cette proposition n'est plus valide.");
    const p = action.payload;
    switch (action.type) {
      case "create_preparation": {
        const res = await createPreparation(p as Parameters<typeof createPreparation>[0]);
        if (!res.ok) return res;
        resultId = res.data?.id ?? null;
        href = `/preparation/${resultId}`;
        break;
      }
      case "create_offer": {
        const res = await createOffer(p as Parameters<typeof createOffer>[0]);
        if (!res.ok) return res;
        resultId = res.data?.id ?? null;
        href = `/offres/${resultId}`;
        break;
      }
      case "add_knowledge": {
        const res = await createKnowledgeText(p as Parameters<typeof createKnowledgeText>[0]);
        if (!res.ok) return res;
        resultId = res.data?.id ?? null;
        href = "/connaissances";
        break;
      }
      case "add_copilot_instruction": {
        const { copilot_profile_id, instruction } = ASSISTANT_ACTION_PAYLOAD_SCHEMAS.add_copilot_instruction.parse(p);
        const { data: copilot } = await ctx.supabase.from("copilot_profiles").select("id, instructions").eq("id", copilot_profile_id).maybeSingle();
        if (!copilot) return fail("Ce copilote n'existe plus.");
        if (copilot.instructions.length >= 30) return fail("Ce copilote a déjà 30 instructions. Supprimes-en une avant d'en ajouter.");
        const next = copilot.instructions.includes(instruction) ? copilot.instructions : [...copilot.instructions, instruction];
        const { error } = await ctx.supabase.from("copilot_profiles").update({ instructions: next }).eq("id", copilot.id);
        if (error) {
          logError("assistant.copilot-instruction", error);
          return GENERIC_ERROR;
        }
        revalidatePath("/copilote");
        resultId = copilot.id;
        href = `/copilote/${copilot.id}`;
        break;
      }
      case "open_page":
        href = ASSISTANT_ACTION_PAYLOAD_SCHEMAS.open_page.parse(p).href;
        break;
    }
  }

  const updated: AssistantAction = { ...action, status: decision === "confirm" ? "done" : "dismissed", resultId };
  // Une page ouverte n'est pas une action « faite » : elle reste disponible.
  if (action.type !== "open_page") {
    const { error } = await ctx.supabase
      .from("assistant_messages")
      .update({ actions: actions.map((a) => (a.id === actionId ? updated : a)) as unknown as never })
      .eq("id", messageId);
    if (error) logError("assistant.action-status", error);
  }
  return { ok: true, data: { action: action.type === "open_page" ? action : updated, href } };
}
