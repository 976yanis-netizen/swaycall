import { beforeEach, expect, it, vi } from "vitest";
import { joinWaitlist } from "../../app/(auth)/actions";

// Vérifie l’action réelle sans écrire dans Supabase ni déclencher un e-mail.
const { limit, upsert } = vi.hoisted(() => ({ limit: vi.fn(), upsert: vi.fn() }));
vi.mock("@/lib/server/rate-limit", () => ({ clientIp: async () => "127.0.0.1", rateLimit: limit }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      expect(table).toBe("waitlist_entries");
      return { upsert };
    },
  }),
}));
vi.mock("@/lib/server/action-result", () => import("../../lib/server/action-result"));
vi.mock("@/lib/server/log", () => ({ logError: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({}));
vi.mock("@/lib/supabase/email-link", () => ({}));
vi.mock("@/lib/supabase/proxy", () => ({}));
vi.mock("@/lib/env", () => ({}));
const submit = (email = "test@example.com") => {
  const data = new FormData();
  data.set("email", email);
  return joinWaitlist(null, data);
};
beforeEach(() => {
  limit.mockReset().mockResolvedValue(true);
  upsert.mockReset().mockResolvedValue({ error: null });
});
it("refuse une adresse invalide sans écriture", async () => {
  expect((await submit("incorrect")).ok).toBe(false);
  expect(upsert).not.toHaveBeenCalled();
});
it("confirme l’inscription après sauvegarde et ignore les doublons", async () => {
  expect((await submit()).ok).toBe(true);
  expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ email: "test@example.com" }), {
    onConflict: "email",
    ignoreDuplicates: true,
  });
});
it("n’affiche pas de succès si la sauvegarde échoue", async () => {
  upsert.mockResolvedValue({ error: new Error("indisponible") });
  expect((await submit()).ok).toBe(false);
});
it("respecte la limite de requêtes", async () => {
  limit.mockResolvedValue(false);
  expect((await submit()).ok).toBe(false);
  expect(upsert).not.toHaveBeenCalled();
});
