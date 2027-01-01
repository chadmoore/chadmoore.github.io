/**
 * Tests for src/lib/daily/unique.ts
 */
import type { DailyDesign } from "@/lib/daily/design";
import { hueGap, keywords, overlap, uniquenessProblems } from "@/lib/daily/unique";

const map: DailyDesign = {
  id: "2027-01-05",
  name: "Line Map",
  idea: "x",
  layout: "map flowing into strips",
  artwork: "transit network lines",
  motion: "x",
  motifs: ["transit map", "stations", "trains"],
  displayFont: "grotesk",
  hue: 250,
  accentHue: 28,
  chroma: 0.2,
  radiusRem: 0,
};
const clock: DailyDesign = {
  ...map,
  id: "2027-01-06",
  name: "Movement",
  layout: "dial with radial text",
  artwork: "interlocking clock gears",
  motifs: ["gears", "dial", "roman numerals"],
  displayFont: "serif",
  accentHue: 90,
};

describe("uniquenessProblems", () => {
  it("passes a design unlike the recent ones, or the first one", () => {
    expect(uniquenessProblems(clock, [map])).toEqual([]);
    expect(uniquenessProblems(clock, [])).toEqual([]);
  });

  it("catches the same idea in other words' order, however long ago in the window", () => {
    const again = { ...clock, layout: "strips flowing into a map", motifs: ["stations", "map of transit", "train"] };
    const problems = uniquenessProblems(again, [{ ...clock, id: "2027-01-04", layout: "other", artwork: "other", motifs: ["q"], name: "Q", displayFont: "mono", accentHue: 200 }, map]);
    expect(problems.join(" ")).toMatch(/layout .* too close to 2027-01-05/);
    expect(problems.join(" ")).toMatch(/motifs with 2027-01-05/);
  });

  it("wants another display font and another accent than the day before only", () => {
    const close = { ...clock, displayFont: map.displayFont, accentHue: 10 };
    expect(uniquenessProblems(close, [map])).toHaveLength(2);
    expect(uniquenessProblems(close, [{ ...clock, id: "x", name: "y", layout: "l", artwork: "a", motifs: ["m"], accentHue: 200 }, map])).toEqual([]);
  });
});

describe("helpers", () => {
  it("measures hues around the wheel", () => {
    expect(hueGap(350, 10)).toBe(20);
    expect(hueGap(0, 180)).toBe(180);
  });

  it("folds plurals and drops filler words", () => {
    expect([...keywords("The Gears of a Clock")]).toEqual(["gear", "clock"]);
    expect(overlap(keywords("gear"), keywords("gears"))).toBe(1);
    expect(overlap(new Set(), new Set())).toBe(0);
  });
});
