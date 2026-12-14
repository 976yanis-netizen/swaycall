import type { z } from "zod";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const fail = (error: string, fieldErrors?: Record<string, string>): ActionResult<never> => ({
  ok: false,
  error,
  fieldErrors,
});

export const UNAUTHENTICATED = fail("Ta session a expiré. Reconnecte-toi pour continuer.");
export const GENERIC_ERROR = fail("Une erreur est survenue. Réessaie dans un instant.");

/** Transforme une erreur Zod en messages par champ. */
export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export const invalid = (error: z.ZodError) =>
  fail("Certains champs sont à corriger.", zodFieldErrors(error));
