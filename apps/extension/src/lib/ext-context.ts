/**
 * Après une mise à jour ou un rechargement de l'extension, l'ancien script de contenu reste
 * dans la page Meet mais ne peut plus parler à l'extension : tout appel à chrome.* lève alors
 * « Extension context invalidated ». Ces aides évitent l'erreur et permettent d'inviter
 * l'utilisateur à recharger la page.
 */
export function extensionAlive(): boolean {
  try {
    return Boolean(globalThis.chrome?.runtime?.id);
  } catch {
    return false;
  }
}

/** Exécute un appel chrome.* asynchrone sans jamais lever d'erreur (renvoie `fallback`). */
export async function safeChrome<T>(fn: () => Promise<T> | T, fallback?: T): Promise<T | undefined> {
  if (!extensionAlive()) return fallback;
  try {
    return await fn();
  } catch {
    return fallback;
  }
}
