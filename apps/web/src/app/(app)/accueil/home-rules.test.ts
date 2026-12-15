import { describe, expect, it } from "vitest";
import { countTrend, formatCallDate, parsePeriod, pickHero, pickNextStep, type PreparationRow, type SetupStep } from "./home-rules";

const prep = (over: Partial<PreparationRow> = {}): PreparationRow => ({ id: "p1", name: "Camille · Atelier", meta: null, objective: null, ready: false, ...over });

describe("parsePeriod", () => {
  it("accepte 7, 30 et 90 et retombe sur 30 sinon", () => {
    expect(parsePeriod("7")).toBe(7);
    expect(parsePeriod("90")).toBe(90);
    expect(parsePeriod(undefined)).toBe(30);
    expect(parsePeriod("15")).toBe(30);
    expect(parsePeriod(["7", "90"])).toBe(7);
    expect(parsePeriod("abc")).toBe(30);
  });
});

describe("countTrend", () => {
  it("exprime la variation par le signe et le libellé", () => {
    expect(countTrend(24, 16, ["appel", "appels"])).toEqual({ direction: "up", label: "+8 appels" });
    expect(countTrend(3, 4, ["appel", "appels"])).toEqual({ direction: "down", label: "−1 appel" });
    expect(countTrend(5, 5, ["appel", "appels"])).toEqual({ direction: "flat", label: "Stable" });
    expect(countTrend(2, 0, ["appel", "appels"])).toEqual({ direction: "up", label: "+2 appels" });
  });
});

describe("pickHero", () => {
  const base = { realCompleted: 0, session: false, recentTranscript: null, preparations: [] } as const;

  it("demande de connecter l'extension sans appel réel ni session", () => {
    expect(pickHero({ ...base, preparations: [] }).action).toMatchObject({ kind: "extension", href: "/extension" });
  });

  it("met en avant la transcription récente", () => {
    const r = pickHero({ ...base, realCompleted: 3, session: true, recentTranscript: { callId: "c1", who: "Élodie" }, preparations: [] });
    expect(r.action).toMatchObject({ kind: "transcript", href: "/appels/c1", label: "Relire la transcription" });
    expect(r.sentence).toContain("Élodie");
  });

  it("préfère la préparation prête la plus récente, sinon la première à compléter", () => {
    const ready = pickHero({ ...base, session: true, preparations: [prep({ id: "a" }), prep({ id: "b", ready: true, name: "Nina" })] });
    expect(ready.action).toMatchObject({ href: "/preparation/b", label: "Ouvrir ma préparation" });
    expect(ready.sentence).toContain("« Nina »");
    const todo = pickHero({ ...base, session: true, preparations: [prep({ id: "a" })] });
    expect(todo.action).toMatchObject({ href: "/preparation/a", label: "Compléter ma préparation" });
  });

  it("propose le premier appel quand la liste vide est confirmée", () => {
    expect(pickHero({ ...base, session: true, preparations: [] }).action.kind).toBe("first-preparation");
  });

  it("retombe sur l'action habituelle si un signal est inconnu", () => {
    expect(pickHero({ ...base, session: null, preparations: [] }).action.kind).toBe("default");
    expect(pickHero({ ...base, realCompleted: null, session: false, preparations: [] }).action.kind).toBe("default");
    expect(pickHero({ ...base, session: true, preparations: null }).action.kind).toBe("default");
    expect(pickHero({ ...base, realCompleted: 2, session: true, preparations: [prep()] }).action.kind).toBe("default");
  });
});

describe("pickNextStep", () => {
  const steps: SetupStep[] = [
    { key: "compte", label: "Compte", href: "/parametres", done: true },
    { key: "extension", label: "Extension", href: "/extension", done: false },
    { key: "activite", label: "Activité", href: "/copilote/activite", done: null },
    { key: "offre", label: "Offre", href: "/offres/nouvelle", done: false },
  ];
  it("évite de répéter la destination du bouton central et ignore les étapes inconnues", () => {
    expect(pickNextStep(steps, "/preparation/nouvelle")?.key).toBe("extension");
    expect(pickNextStep(steps, "/extension")?.key).toBe("offre");
    expect(pickNextStep(steps.slice(0, 3), "/extension")).toBeNull();
  });
});

describe("formatCallDate", () => {
  it("formate en heure de Paris et ajoute l'année si besoin", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    expect(formatCallDate("2026-12-12T13:30:00Z", now)).toBe("12 déc. à 14:30");
    expect(formatCallDate("2025-12-12T13:30:00Z", now)).toBe("12 déc. 2025 à 14:30");
  });
});
