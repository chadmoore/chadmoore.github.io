import { DEFAULT_TUNING, particleCount, strokeAlpha, strokeWidth, traceColor } from "@/lib/genome/driftAnimation";

describe("driftAnimation", () => {
  it("ships a calm tuning: a few long, soft lines drifting slowly", () => {
    expect(DEFAULT_TUNING).toEqual({
      particles: 26,
      speed: 0.5,
      lineWidth: 1,
      alpha: 0.28,
      fade: 0.006,
      lifespan: [240, 600],
    });
  });

  it("keeps the trace partly transparent so it never covers the text", () => {
    expect(DEFAULT_TUNING.alpha).toBeLessThanOrEqual(0.3);
    expect(DEFAULT_TUNING.fade).toBeGreaterThan(0);
  });

  it("draws brighter traces on dark pages than on light ones", () => {
    expect(traceColor(200, 0.1, 0, true)).toBe("oklch(0.8 0.130 200)");
    expect(traceColor(200, 0.1, 0, false)).toBe("oklch(0.5 0.130 200)");
  });
});

describe("particleCount", () => {
  it("scales with the canvas area, so small art panels aren't crowded", () => {
    expect(particleCount(DEFAULT_TUNING, 1200, 700)).toBe(26);
    expect(particleCount(DEFAULT_TUNING, 2400, 700)).toBe(52);
    expect(particleCount(DEFAULT_TUNING, 600, 350)).toBe(7);
  });

  it("keeps a few lines on tiny canvases", () => {
    expect(particleCount(DEFAULT_TUNING, 100, 100)).toBe(4);
  });
});

describe("strokeWidth", () => {
  it("lets heavier styles draw thicker, but gently", () => {
    expect(strokeWidth(DEFAULT_TUNING, 1)).toBeCloseTo(1);
    expect(strokeWidth(DEFAULT_TUNING, 4)).toBeCloseTo(2);
  });
});

describe("strokeAlpha", () => {
  it("fades each line in and out over its life instead of popping", () => {
    expect(strokeAlpha(DEFAULT_TUNING, 0, 400)).toBe(0);
    expect(strokeAlpha(DEFAULT_TUNING, 200, 400)).toBeCloseTo(0.28);
    expect(strokeAlpha(DEFAULT_TUNING, 400, 400)).toBeCloseTo(0);
    expect(strokeAlpha(DEFAULT_TUNING, 100, 400)).toBeLessThan(0.28);
  });
});
