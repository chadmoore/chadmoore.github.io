/**
 * Tests for src/lib/genome/species.ts
 */
import {
  SPECIES,
  SPECIES_IDS,
  DISPLAY_FONTS,
  speciesWeight,
  livingSpecies,
  pickSpecies,
  getSpecies,
  RETIRE_AFTER_DAYS,
} from "@/lib/genome/species";
import { createRng } from "@/lib/genome/prng";

const day = new Date("2026-12-21T12:00:00Z");

describe("SPECIES registry", () => {
  it("has one entry per id", () => {
    expect(SPECIES.map((s) => s.id).sort()).toEqual([...SPECIES_IDS].sort());
  });

  it.each(SPECIES.map((s) => [s.id, s]))("%s has valid traits", (_id, s) => {
    expect(s.fonts.length).toBeGreaterThan(0);
    for (const f of s.fonts) expect(DISPLAY_FONTS).toContain(f);
    expect(s.radius.length).toBeGreaterThan(0);
    expect(s.chroma[0]).toBeLessThanOrEqual(s.chroma[1]);
    expect(Number.isNaN(Date.parse(s.added))).toBe(false);
    expect(s.description.length).toBeGreaterThan(0);
  });
});

describe("speciesWeight", () => {
  const s = getSpecies("bento");

  it("is 1 on the day a species is added", () => {
    expect(speciesWeight(s, new Date(s.added))).toBe(1);
  });

  it("decays with age so newer styles win more often", () => {
    const later = new Date(Date.parse(s.added) + 200 * 86400000);
    expect(speciesWeight(s, later)).toBeLessThan(0.5);
  });

  it("retires a species after its time", () => {
    const old = new Date(Date.parse(s.added) + (RETIRE_AFTER_DAYS + 1) * 86400000);
    expect(speciesWeight(s, old)).toBe(0);
  });
});

describe("livingSpecies", () => {
  it("never returns an empty pool", () => {
    expect(livingSpecies(new Date("2040-01-01")).length).toBeGreaterThan(0);
  });
});

describe("pickSpecies", () => {
  it("is deterministic for a seed", () => {
    expect(pickSpecies(createRng("x"), day).id).toBe(pickSpecies(createRng("x"), day).id);
  });

  it("never picks the excluded species", () => {
    for (let i = 0; i < 100; i++) {
      expect(pickSpecies(createRng(`s${i}`), day, "terminal").id).not.toBe("terminal");
    }
  });

  it("reaches every species across seeds", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) seen.add(pickSpecies(createRng(`seed${i}`), day).id);
    expect([...seen].sort()).toEqual(livingSpecies(day).map((s) => s.id).sort());
  });
});

describe("species motion", () => {
  it("gives the moving lines only to Aurora, whose idea is drifting light", () => {
    expect(SPECIES.filter((s) => s.motion === "lines").map((s) => s.id)).toEqual(["aurora"]);
  });

  it("leaves a style still unless it declares motion", () => {
    const { motion, ...rest } = getSpecies("aurora");
    expect(motion).toBe("lines");
    expect((rest as { motion?: string }).motion).toBeUndefined();
    expect(SPECIES.filter((s) => s.id !== "aurora").every((s) => s.motion === undefined)).toBe(true);
  });
});

describe("light and dark", () => {
  it("lets every style follow the visitor's light or dark setting", () => {
    expect(SPECIES.every((s) => s.scheme === "auto")).toBe(true);
  });
});

describe("new styles", () => {
  it("differ from each other in name and description", () => {
    expect(new Set(SPECIES.map((s) => s.name)).size).toBe(SPECIES.length);
    expect(new Set(SPECIES.map((s) => s.description)).size).toBe(SPECIES.length);
  });
});
