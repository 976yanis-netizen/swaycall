import { describe, expect, it } from "vitest";
import { EnergyVad } from "./vad";
import { PLATFORMS, platformFor } from "./platforms";

describe("EnergyVad", () => {
  it("valide un tour après de la parole suivie d'un silence", () => {
    const vad = new EnergyVad(0.01, 300, 700);
    const results: boolean[] = [];
    for (let i = 0; i < 5; i++) results.push(vad.push(0.05, 100)); // 500 ms de parole
    for (let i = 0; i < 7; i++) results.push(vad.push(0.001, 100)); // 700 ms de silence
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(results.at(-1)).toBe(true);
  });
  it("ignore un bruit bref", () => {
    const vad = new EnergyVad(0.01, 300, 700);
    vad.push(0.05, 100);
    const ended = Array.from({ length: 10 }, () => vad.push(0.001, 100));
    expect(ended.some(Boolean)).toBe(false);
  });
  it("coupe un tour trop long", () => {
    const vad = new EnergyVad(0.01, 300, 700, 2000);
    const ended = Array.from({ length: 25 }, () => vad.push(0.05, 100));
    expect(ended.some(Boolean)).toBe(true);
  });
});

describe("plateformes", () => {
  it("reconnaît une réunion Google Meet", () => {
    expect(platformFor("https://meet.google.com/abc-defg-hij")?.isInMeeting("https://meet.google.com/abc-defg-hij")).toBe(true);
    expect(platformFor("https://meet.google.com/")?.isInMeeting("https://meet.google.com/")).toBe(false);
  });
  it("Teams et Zoom sont prévus mais pas encore pris en charge", () => {
    expect(PLATFORMS.filter((p) => !p.supported).map((p) => p.id)).toEqual(["teams", "zoom"]);
  });
});
