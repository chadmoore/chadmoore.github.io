/**
 * Tests for src/lib/genome/rotation.ts — dealing styles in rounds.
 */
import { buildGenome } from "@/lib/genome/genome";
import { minGap, ROTATION_START, roundsThrough, rotationSpecies, upcoming } from "@/lib/genome/rotation";
import { livingSpecies, SPECIES, SPECIES_IDS } from "@/lib/genome/species";

const noon = (day: string) => new Date(`${day}T12:00:00Z`);
const DAY_MS = 24 * 60 * 60 * 1000;
const posts = [
  { slug: "iteration-with-agents", tags: ["meta", "agentic workflows", "ai"] },
  { slug: "hello-world", tags: ["meta", "intro"] },
];

describe("rotation", () => {
  // Through late 2027, before the first styles reach their one-year retirement.
  const rounds = roundsThrough(noon("2027-11-30"));
  const days = rounds.flatMap((r) => r.order);

  it("deals every living species exactly once per round", () => {
    for (const round of rounds) {
      const living = livingSpecies(noon(round.start)).map((s) => s.id).sort();
      expect([...round.order].sort()).toEqual(living);
    }
  });

  it("never brings a style back within minGap days, across round boundaries too", () => {
    const last = new Map<string, number>();
    days.forEach((id, i) => {
      if (last.has(id)) expect(i - (last.get(id) as number)).toBeGreaterThanOrEqual(minGap(SPECIES.length));
      last.set(id, i);
    });
  });

  it("never shows the same style two days running, including the day before the rotation began", () => {
    const before = buildGenome({ date: new Date(noon(ROTATION_START).getTime() - DAY_MS), posts }).species;
    [before, ...days].forEach((id, i, all) => {
      if (i > 0) expect(id).not.toBe(all[i - 1]);
    });
  });

  it("is deterministic per day", () => {
    expect(upcoming(noon("2027-02-03"), 20)).toEqual(upcoming(noon("2027-02-03"), 20));
  });

  it("shows the styles added with the rotation first, so new ones are seen soon", () => {
    const newcomers = SPECIES.filter((s) => s.added === ROTATION_START).map((s) => s.id);
    expect(rounds[0].order.slice(0, newcomers.length).sort()).toEqual(newcomers.sort());
  });

  it("reaches every species", () => {
    expect([...new Set(days)].sort()).toEqual([...SPECIES_IDS].sort());
  });

  it("refuses days before the rotation began", () => {
    expect(() => rotationSpecies(noon("2026-12-30"))).toThrow(/rotation starts/);
  });
});

describe("history stays put", () => {
  it("rebuilds the archived days before the rotation exactly as they were", () => {
    const archived: Record<string, string> = {
      "2026-12-21": "poster",
      "2026-12-22": "terminal",
      "2026-12-23": "editorial",
      "2026-12-24": "aurora",
      "2026-12-25": "bento",
      "2026-12-26": "editorial",
      "2026-12-27": "bento",
      "2026-12-28": "editorial",
      "2026-12-29": "aurora",
      "2026-12-30": "bento",
      "2026-12-31": "aurora",
      "2027-01-01": "bento",
    };
    for (const [day, species] of Object.entries(archived)) {
      expect(buildGenome({ date: noon(day), posts }).species).toBe(species);
    }
  });

  it("doesn't change a dealt day when a species is added or retired later", () => {
    const before = upcoming(noon(ROTATION_START), 60);
    const added = [...SPECIES, { ...SPECIES[5], id: "swiss" as const, name: "Later", added: "2027-02-20" }];
    const retired = SPECIES.map((s) => (s.id === "poster" ? { ...s, retired: "2027-02-20" } : s));
    expect(upcoming(noon(ROTATION_START), 40, added)).toEqual(before.slice(0, 40));
    expect(upcoming(noon(ROTATION_START), 40, retired)).toEqual(before.slice(0, 40));
  });

  it("leaves the first round as it was dealt when Sketchbook joins in the second", () => {
    const [first, second] = roundsThrough(noon("2027-01-20"));
    expect(first.order).not.toContain("sketchbook");
    expect(second.order[0]).toBe("sketchbook");
  });
});
