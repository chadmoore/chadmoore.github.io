import { DEFAULT_TUNING, traceColor } from "@/lib/genome/driftAnimation";

describe("driftAnimation", () => {
  it("ships the Medium tuning Chad picked: visible but calm", () => {
    expect(DEFAULT_TUNING).toEqual({ particles: 70, speed: 1.0, lineWidth: 1.25, alpha: 0.55, fade: 0.025 });
  });

  it("keeps the trace partly transparent so it never covers the text", () => {
    expect(DEFAULT_TUNING.alpha).toBeLessThan(0.7);
    expect(DEFAULT_TUNING.fade).toBeGreaterThan(0);
  });

  it("draws brighter traces on dark pages than on light ones", () => {
    expect(traceColor(200, 0.1, 0, true)).toBe("oklch(0.8 0.130 200)");
    expect(traceColor(200, 0.1, 0, false)).toBe("oklch(0.5 0.130 200)");
  });
});
