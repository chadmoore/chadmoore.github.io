/**
 * Tests for src/lib/genome/genome.ts
 */
import { buildGenome, genomeCssVars, generationNumber, DISPLAY_FONTS } from "@/lib/genome/genome";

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
      expect(g.chroma).toBeGreaterThanOrEqual(0.1);
      expect(g.chroma).toBeLessThanOrEqual(0.2);
      expect(g.radiusRem).toBeGreaterThanOrEqual(0.125);
      expect(g.radiusRem).toBeLessThanOrEqual(1.25);
      expect(DISPLAY_FONTS).toContain(g.displayFont);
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
