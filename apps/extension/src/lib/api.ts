import type { ExtensionTokenResponse } from "@swaycall/shared";
import { APP_URL } from "./config";
import { clearTokens, readAccess, readRefresh, saveTokens } from "./secure-store";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

let refreshing: Promise<boolean> | null = null;

/** Échange un jeton de renouvellement (avec rotation). Une seule requête à la fois. */
export function refreshTokens(): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const refresh = await readRefresh();
      if (!refresh || new Date(refresh.expiresAt).getTime() < Date.now()) return false;
      const res = await fetch(`${APP_URL}/api/extension/token`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ grant_type: "refresh_token", refresh_token: refresh.token }),
      });
      if (!res.ok) {
        if (res.status === 400 || res.status === 401) await clearTokens();
        return false;
      }
      await saveTokens((await res.json()) as ExtensionTokenResponse);
      return true;
    } catch {
      return false;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

async function validAccessToken(): Promise<string | null> {
  const access = await readAccess();
  if (access && new Date(access.expiresAt).getTime() - Date.now() > 60_000) return access.token;
  if (await refreshTokens()) return (await readAccess())?.token ?? null;
  return null;
}

/** Appel authentifié à l'API de l'app. Renouvelle le jeton une fois si nécessaire. */
export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await validAccessToken();
    if (!token) throw new ApiError(401, "signed_out", "Connecte l'extension à ton compte SwayCall.");
    let res: Response;
    try {
      res = await fetch(`${APP_URL}${path}`, {
        method: init.method ?? (init.body ? "POST" : "GET"),
        headers: { authorization: `Bearer ${token}`, ...(init.body ? { "content-type": "application/json" } : {}) },
        body: init.body ? JSON.stringify(init.body) : undefined,
        // Une requête sans réponse ne doit pas bloquer les suggestions suivantes.
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new ApiError(0, "network", "Impossible de joindre SwayCall. Vérifie ta connexion.");
    }
    if (res.status === 401 && attempt === 0) {
      await chrome.storage.session.remove("access");
      continue;
    }
    const data = (await res.json().catch(() => ({}))) as { error?: { code?: string; message?: string } };
    if (!res.ok) throw new ApiError(res.status, data.error?.code ?? "error", data.error?.message ?? "Une erreur est survenue.");
    return data as T;
  }
  throw new ApiError(401, "signed_out", "Ta session a expiré. Reconnecte l'extension.");
}

export async function exchangeCode(code: string, verifier: string): Promise<void> {
  const res = await fetch(`${APP_URL}/api/extension/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ grant_type: "authorization_code", code, code_verifier: verifier, extension_id: chrome.runtime.id }),
  });
  if (!res.ok) throw new ApiError(res.status, "invalid_grant", "Le code d'association est invalide ou a expiré.");
  await saveTokens((await res.json()) as ExtensionTokenResponse);
}
