import { beforeEach, expect, it, vi } from "vitest";
import { joinWaitlist } from "../../app/(auth)/actions";

// Vérifie l’action réelle sans écrire dans Supabase ni déclencher un e-mail.
// L’inscription passe par enrollMember (liste d’attente et Rewards synchronisées).
const { limit, enroll } = vi.hoisted(() => ({ limit: vi.fn(), enroll: vi.fn() }));
vi.mock("@/lib/server/rate-limit", () => ({ clientIp: async () => "127.0.0.1", rateLimit: limit }));
vi.mock("@/lib/server/rewards/core", () => ({ enrollMember: enroll }));
vi.mock("@/lib/supabase/admin", () => ({}));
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
  enroll.mockReset().mockResolvedValue("sent");
});
it("refuse une adresse invalide sans écriture", async () => {
  expect((await submit("incorrect")).ok).toBe(false);
  expect(enroll).not.toHaveBeenCalled();
});
it("inscrit à la liste d’attente et à Rewards avec la même adresse", async () => {
  const result = await submit();
  expect(result.ok).toBe(true);
  expect(enroll).toHaveBeenCalledWith("test@example.com", { source: "waitlist" });
  expect(result.ok && result.message).toContain("Rewards");
});
it("confirme l’inscription même si l’e-mail d’activation n’a pas pu partir", async () => {
  enroll.mockResolvedValue("email_failed");
  const result = await submit();
  expect(result.ok).toBe(true);
  expect(result.ok && result.message).not.toContain("boîte mail");
});
it("n’affiche pas de succès si la sauvegarde échoue", async () => {
  enroll.mockResolvedValue("error");
  expect((await submit()).ok).toBe(false);
});
it("refuse les adresses jetables", async () => {
  enroll.mockResolvedValue("disposable");
  expect((await submit("a@yopmail.com")).ok).toBe(false);
});
it("respecte la limite de requêtes", async () => {
  limit.mockResolvedValue(false);
  expect((await submit()).ok).toBe(false);
  expect(enroll).not.toHaveBeenCalled();
});
