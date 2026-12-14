/**
 * Stockage des jetons de l'extension.
 * - Jeton d'accès (1 h) : chrome.storage.session, réservé aux contextes de l'extension
 *   (inaccessible aux scripts de contenu, donc jamais exposé sur la page Meet).
 * - Jeton de renouvellement (30 j) : IndexedDB de l'origine de l'extension, que les pages web
 *   et les scripts de contenu ne peuvent pas lire.
 */
export interface StoredTokens {
  accessToken: string;
  accessExpiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
  sessionId: string;
}

const DB = "swaycall";
const STORE = "kv";

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

export async function saveTokens(t: StoredTokens) {
  await chrome.storage.session.set({ access: { token: t.accessToken, expiresAt: t.accessExpiresAt, sessionId: t.sessionId } });
  await idb("readwrite", (s) => s.put({ token: t.refreshToken, expiresAt: t.refreshExpiresAt, sessionId: t.sessionId }, "refresh"));
}

export async function readAccess(): Promise<{ token: string; expiresAt: string } | null> {
  const { access } = await chrome.storage.session.get("access");
  return (access as { token: string; expiresAt: string } | undefined) ?? null;
}

export async function readRefresh(): Promise<{ token: string; expiresAt: string } | null> {
  return (await idb<{ token: string; expiresAt: string } | undefined>("readonly", (s) => s.get("refresh"))) ?? null;
}

export async function clearTokens() {
  await chrome.storage.session.remove("access");
  await idb("readwrite", (s) => s.delete("refresh"));
}
