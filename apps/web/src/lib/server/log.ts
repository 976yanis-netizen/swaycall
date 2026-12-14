import "server-only";

/** Journalisation serveur sans données sensibles (pas de contenu, pas de jetons). */
export function logError(scope: string, error: unknown, meta?: Record<string, string | number | boolean | null>) {
  const message = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : String(error);
  console.error(`[swaycall:${scope}]`, message, meta ?? {});
}
