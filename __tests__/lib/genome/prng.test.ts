/**
 * Tests for src/lib/genome/prng.ts
 */
import { hashString, createRng } from "@/lib/genome/prng";

describe("hashString", () => {
  it("is deterministic", () => {
    expect(hashString("chadmoore.info")).toBe(hashString("chadmoore.info"));
  });

  it("returns an unsigned 32-bit integer", () => {
    const h = hashString("anything");
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(2 ** 32);
  });

  it("differs for different inputs", () => {
    expect(hashString("a")).not.toBe(hashString("b"));
  });
});

describe("createRng", () => {
  it("produces the same sequence for the same seed", () => {
    const a = createRng("seed");
    const b = createRng("seed");
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });

  it("produces different sequences for different seeds", () => {
    expect(createRng("x").next()).not.toBe(createRng("y").next());
  });

  it("keeps next() within [0, 1)", () => {
    const rng = createRng("bounds");
    for (let i = 0; i < 500; i++) {
      const n = rng.next();
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });

  it("keeps range() within its bounds", () => {
    const rng = createRng("range");
    for (let i = 0; i < 200; i++) {
      const n = rng.range(10, 20);
      expect(n).toBeGreaterThanOrEqual(10);
      expect(n).toBeLessThan(20);
    }
  });

  it("int() returns integers inside the inclusive range", () => {
    const rng = createRng("int");
    for (let i = 0; i < 200; i++) {
      const n = rng.int(1, 3);
      expect([1, 2, 3]).toContain(n);
    }
  });

  it("pick() returns an element of the array", () => {
    const rng = createRng("pick");
    const options = ["a", "b", "c"] as const;
    expect(options).toContain(rng.pick(options));
  });
});
