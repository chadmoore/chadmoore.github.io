/**
 * Tests for src/lib/genome/genome.ts
 */
import { buildGenome, genomeCssVars, generationNumber, DISPLAY_FONTS } from "@/lib/genome/genome";
import { getSpecies } from "@/lib/genome/species";

const day = new Date("2026-12-21T12:00:00Z");
const posts = [{ slug: "newest", tags: ["ai"] }, { slug: "older", tags: ["meta"] }];

describe("generationNumber", () => {
  it("counts days since the first post", () => {
    expect(generationNumber(new Date("2026-02-21T00:00:00Z"))).toBe(0);
    expect(generationNumber(new Date("2026-02-22T05:00:00Z"))).toBe(1);
  });
});

describe("buildGenome", () => {
  it("is deterministic for the same day and posts", () => {
    expect(buildGenome({ date: day, posts })).toEqual(buildGenome({ date: day, posts }));
  });

  it("mutates when the day changes", () => {
    const tomorrow = new Date("2026-12-22T12:00:00Z");
    expect(buildGenome({ date: tomorrow, posts }).seed).not.toBe(buildGenome({ date: day, posts }).seed);
  });

  it("mutates when a new post lands", () => {
    const withNew = [{ slug: "brand-new", tags: ["gaming"] }, ...posts];
    expect(buildGenome({ date: day, posts: withNew }).hue).not.toBe(buildGenome({ date: day, posts }).hue);
  });

  it("honours an explicit seed override", () => {
    const a = buildGenome({ date: day, posts, seedOverride: "fixed" });
    const b = buildGenome({ date: new Date("2027-01-01T00:00:00Z"), posts, seedOverride: "fixed" });
    expect(a.seed).toBe(b.seed);
  });

  it("keeps every trait inside its allowed range", () => {
    for (let i = 0; i < 50; i++) {
      const g = buildGenome({ date: day, posts, seedOverride: `s${i}` });
      expect(g.hue).toBeGreaterThanOrEqual(0);
      expect(g.hue).toBeLessThan(360);
      expect(g.accentHue).toBeGreaterThanOrEqual(0);
      expect(g.accentHue).toBeLessThan(360);
      const species = getSpecies(g.species);
      expect(g.chroma).toBeGreaterThanOrEqual(species.chroma[0]);
      expect(g.chroma).toBeLessThanOrEqual(species.chroma[1]);
      expect(species.radius).toContain(g.radiusRem);
      expect(species.fonts).toContain(g.displayFont);
      expect(DISPLAY_FONTS).toContain(g.displayFont);
      expect(g.scheme).toBe(species.scheme);
    }
  });

  it("never repeats the previous day's species", () => {
    let prev = buildGenome({ date: new Date("2026-12-01T12:00:00Z"), posts }).species;
    for (let d = 2; d <= 31; d++) {
      const date = new Date(`2026-12-${String(d).padStart(2, "0")}T12:00:00Z`);
      const next = buildGenome({ date, posts }).species;
      expect(next).not.toBe(prev);
      prev = next;
    }
  });

  it("records the generation number", () => {
    expect(buildGenome({ date: day, posts }).generation).toBe(generationNumber(day));
  });

  it("works with no posts at all", () => {
    expect(buildGenome({ date: day, posts: [] }).tint).toBeNull();
  });
});

describe("genomeCssVars", () => {
  it("emits the CSS custom properties the theme reads", () => {
    const vars = genomeCssVars(buildGenome({ date: day, posts }));
    expect(Object.keys(vars).sort()).toEqual(
      ["--g-accent-hue", "--g-chroma", "--g-display", "--g-hue", "--g-radius"].sort(),
    );
    expect(vars["--g-radius"]).toMatch(/rem$/);
    expect(vars["--g-display"]).toMatch(/^var\(--font-/);
  });
});
