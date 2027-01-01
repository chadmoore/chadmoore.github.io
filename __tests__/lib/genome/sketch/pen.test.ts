/**
 * Tests for src/lib/genome/sketch/pen.ts
 */
import { createRng } from "@/lib/genome/prng";
import { arc, Pen, place, rect } from "@/lib/genome/sketch/pen";

const pen = (seed = "x") => new Pen(createRng(seed));
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe("Pen", () => {
  it("draws the same line for the same seed and another for a new one", () => {
    const draw = (seed: string) => pen(seed).stroke([[0, 0], [100, 0]]).marks[0].d;
    expect(draw("a")).toBe(draw("a"));
    expect(draw("a")).not.toBe(draw("b"));
  });

  it("never writes a broken number into a path", () => {
    const p = pen();
    p.stroke([[0, 0], [0, 0]]).outline(rect(0, 0, 40, 60)).loop(arc(0, 0, 20, 20)).fill(rect(0, 0, 9, 9), "wash", [2, 1], true);
    p.hatch([rect(0, 0, 40, 60)]).marker([rect(0, 0, 40, 60)], 50, "wash");
    for (const { d } of p.marks) expect(d).not.toMatch(/NaN|Infinity|undefined/);
  });

  it("keeps an outline close to the shape it follows", () => {
    const { d } = pen().outline(rect(0, 0, 100, 50)).marks[0];
    const ns = numbers(d);
    const xs = ns.filter((_, i) => i % 2 === 0);
    const ys = ns.filter((_, i) => i % 2 === 1);
    expect(Math.min(...xs)).toBeGreaterThan(-8);
    expect(Math.max(...xs)).toBeLessThan(108);
    expect(Math.min(...ys)).toBeGreaterThan(-8);
    expect(Math.max(...ys)).toBeLessThan(58);
  });

  it("draws each straight side as its own stroke and a round shape in one", () => {
    const strokes = (d: string) => (d.match(/M/g) ?? []).length;
    expect(strokes(pen().outline(rect(0, 0, 90, 60)).marks[0].d)).toBe(4);
    expect(strokes(pen().outline(arc(0, 0, 50, 50).slice(0, -1)).marks[0].d)).toBe(1);
  });

  it("cuts hatching to the shape and leaves its holes empty", () => {
    const { d, line } = pen().hatch([rect(0, 0, 90, 90), rect(30, 30, 30, 30)], 0, 6).marks[0];
    expect(line).toBeGreaterThan(0);
    for (const stroke of d.split("M").slice(1)) {
      const [x1, y, , , x2] = numbers(stroke);
      expect(x1).toBeGreaterThanOrEqual(0);
      expect(x2).toBeLessThanOrEqual(90);
      if (y > 30 && y < 60) expect(x2 <= 30 || x1 >= 60).toBe(true);
    }
  });
});

describe("place", () => {
  it("turns, scales, then moves", () => {
    const [[x, y]] = place([[10, 0]], 5, 7, 2, 90);
    expect(x).toBeCloseTo(5);
    expect(y).toBeCloseTo(27);
  });
});
