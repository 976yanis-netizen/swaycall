import { expect, it, vi } from "vitest";
import { loginEmail } from "./email";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/env", () => ({ serverEnv: {} }));
vi.mock("@/lib/server/log", () => ({ logError: vi.fn() }));

const url = "https://app.swaycall.fr/rewards/connexion/verifier?t=abc&x=1";

it("confirme la liste d'attente et invite à répondre", () => {
  const mail = loginEmail(url, "waitlist");
  expect(mail.subject).toBe("Tu es sur la liste d'attente");
  expect(mail.text).toContain("Réponds directement à cet e-mail");
  expect(mail.text).toContain(url);
  expect(mail.html).toContain("t=abc&amp;x=1");
  expect(mail.html).toContain("24 heures");
});

it("garde le lien de connexion court pour un membre déjà confirmé", () => {
  const mail = loginEmail(url, "login");
  expect(mail.text).toContain("15 minutes");
  expect(mail.text).not.toContain("liste d'attente");
});
