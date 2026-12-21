/**
 * Tests for src/lib/genome/art.ts
 */
import { flowField, sigil } from "@/lib/genome/art";

describe("flowField", () => {
  it("is deterministic for a seed", () => {
    expect(flowField("abc", { width: 800, height: 400, lines: 10 })).toEqual(
      flowField("abc", { width: 800, height: 400, lines: 10 }),
    );
  });

  it("returns the requested number of SVG path strings", () => {
    const paths = flowField("abc", { width: 800, height: 400, lines: 12 });
    expect(paths).toHaveLength(12);
    for (const d of paths) expect(d).toMatch(/^M[\d.-]+ [\d.-]+( L[\d.-]+ [\d.-]+)+$/);
  });

  it("keeps every point on the canvas", () => {
    const paths = flowField("edges", { width: 300, height: 200, lines: 30 });
    for (const d of paths) {
      const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
      nums.forEach((n, i) => {
        expect(n).toBeGreaterThanOrEqual(-1);
        expect(n).toBeLessThanOrEqual(i % 2 === 0 ? 301 : 201);
      });
    }
  });

  it("changes with the seed", () => {
    expect(flowField("a", { width: 100, height: 100, lines: 3 })).not.toEqual(
      flowField("b", { width: 100, height: 100, lines: 3 }),
    );
  });
});

describe("sigil", () => {
  it("is deterministic per slug", () => {
    expect(sigil("hello-world", [])).toEqual(sigil("hello-world", []));
  });

  it("differs between slugs", () => {
    expect(sigil("one", []).paths).not.toEqual(sigil("two", []).paths);
  });

  it("takes its hue from the post's topic when there is one", () => {
    expect(sigil("x", ["ai"]).hue).toBe(sigil("y", ["ai"]).hue);
  });

  it("stays inside a 0..100 viewBox", () => {
    const { paths } = sigil("bounds-check", ["gaming"]);
    expect(paths.length).toBeGreaterThan(0);
    const nums = paths.join(" ").match(/-?\d+(\.\d+)?/g)!.map(Number);
    for (const n of nums) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(100);
    }
  });
});
