import { describe, expect, it } from "vitest";
import { saysWouldRestart } from "./wouldRestart";

describe("saysWouldRestart", () => {
  it.each([
    "No",
    "no.",
    "No, the market is too small",
    "Nope",
    "nah",
    "Never again",
    "Not really",
    "Probably not",
    "Nunca",
    "Jamás",
    "¡No!",
    "Creo que no",
    "probablemente no, pero...",
  ])("treats %j as no", (answer) => {
    expect(saysWouldRestart(answer)).toBe(false);
  });

  it.each([
    "Yes",
    "Sí, con menos alcance",
    "Maybe with a co-founder",
    "Only after 2 user interviews",
    "Now I'd start with pricing",
    "Notion-style, but smaller",
  ])("treats %j as yes", (answer) => {
    expect(saysWouldRestart(answer)).toBe(true);
  });

  it("treats empty as no", () => {
    expect(saysWouldRestart("")).toBe(false);
    expect(saysWouldRestart("   ")).toBe(false);
    expect(saysWouldRestart(null)).toBe(false);
    expect(saysWouldRestart(undefined)).toBe(false);
  });
});
