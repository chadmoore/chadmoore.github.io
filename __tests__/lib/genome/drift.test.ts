/**
 * Tests for src/lib/genome/drift.ts
 */
import { driftDegrees, driftSeed, MAX_DRIFT_DEGREES, particleExpired } from "@/lib/genome/drift";

const at = (h: number, m = 0) => new Date(2026, 11, 21, h, m);

describe("driftDegrees", () => {
  it("is at its coolest at midnight", () => {
    expect(driftDegrees(at(0))).toBe(-MAX_DRIFT_DEGREES);
  });

  it("is at its warmest at noon", () => {
    expect(driftDegrees(at(12))).toBe(MAX_DRIFT_DEGREES);
  });

  it("passes through zero at 6am", () => {
    expect(Math.abs(driftDegrees(at(6)))).toBeLessThan(0.05);
  });

  it("never exceeds the maximum swing", () => {
    for (let h = 0; h < 24; h++) {
      expect(Math.abs(driftDegrees(at(h, 30)))).toBeLessThanOrEqual(MAX_DRIFT_DEGREES);
    }
  });
});

describe("driftSeed", () => {
  it("combines the genome seed with the local date", () => {
    expect(driftSeed("abc", at(9))).toBe("abc|2026-12-21");
  });

  it("changes from one day to the next", () => {
    expect(driftSeed("abc", new Date(2026, 11, 22))).not.toBe(driftSeed("abc", at(9)));
  });
});

describe("particleExpired", () => {
  const p = { x: 50, y: 50, age: 10, life: 100 };

  it("keeps a live particle on the canvas", () => {
    expect(particleExpired(p, 100, 100)).toBe(false);
  });

  it("respawns a particle that outlived its lifespan", () => {
    expect(particleExpired({ ...p, age: 100 }, 100, 100)).toBe(true);
  });

  it("respawns a particle that left the canvas", () => {
    expect(particleExpired({ ...p, x: -1 }, 100, 100)).toBe(true);
    expect(particleExpired({ ...p, y: 101 }, 100, 100)).toBe(true);
  });
});
