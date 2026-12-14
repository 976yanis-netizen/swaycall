import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logError } from "@/lib/server/log";

export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60; // 1 h
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 jours
export const AUTH_CODE_TTL_SECONDS = 120;

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const sha256Base64Url = (value: string) => createHash("sha256").update(value).digest("base64url");
export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

export function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export interface ExtensionAuth {
  userId: string;
  workspaceId: string;
  sessionId: string;
}

/** Réponse d'erreur JSON homogène, sans détail interne. */
export function apiError(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

export function apiJson<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/** Vérifie le jeton d'accès de l'extension (Authorization: Bearer ...). */
export async function authenticateExtension(request: Request): Promise<ExtensionAuth | null> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer ([A-Za-z0-9_-]{20,200})$/.exec(header);
  if (!match) return null;
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("extension_sessions")
      .select("id, user_id, workspace_id, access_expires_at, revoked_at, last_used_at")
      .eq("access_token_hash", sha256(match[1]!))
      .maybeSingle();
    if (!data || data.revoked_at || new Date(data.access_expires_at) <= new Date()) return null;
    // Mise à jour de la dernière utilisation, au plus une fois par minute.
    if (!data.last_used_at || Date.now() - new Date(data.last_used_at).getTime() > 60_000) {
      await admin.from("extension_sessions").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
    }
    return { userId: data.user_id, workspaceId: data.workspace_id, sessionId: data.id };
  } catch (e) {
    logError("extension-auth", e);
    return null;
  }
}

export const UNAUTHORIZED = () => apiError(401, "unauthorized", "Session expirée. Reconnecte l'extension à ton compte.");
export const NOT_FOUND = () => apiError(404, "not_found", "Ressource introuvable.");
export const BAD_REQUEST = (message = "Requête invalide.") => apiError(400, "bad_request", message);
export const SERVER_ERROR = () => apiError(500, "server_error", "Une erreur est survenue. Réessaie dans un instant.");
export const RATE_LIMITED = () => apiError(429, "rate_limited", "Trop de requêtes. Patiente un instant.");

/** Lit et valide un corps JSON borné en taille. */
export async function readJson(request: Request, maxBytes = 256 * 1024): Promise<unknown> {
  const text = await request.text();
  if (text.length > maxBytes) throw new Error("payload_too_large");
  return text ? JSON.parse(text) : {};
}
