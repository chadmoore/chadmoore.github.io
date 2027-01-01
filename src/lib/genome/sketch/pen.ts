/**
 * A seeded pen — turns plain outlines into lines that look drawn by hand.
 *
 * Every stroke is a thin filled ribbon rather than an SVG stroke, so its
 * width swells and tapers the way ink does. Points wander a little off
 * the true line, strokes overshoot their corners, and hatching is cut to
 * the shape it shades. Same seed, same hand.
 *
 * Pure: points in, SVG path data out. Colours are named, not chosen
 * here, so the drawing follows the style's light and dark tokens.
 */
import type { Rng } from "../prng";

export type Pt = readonly [number, number];

/** What a mark is made with. The component maps each to a theme colour. */
export type Tone = "ink" | "paper" | "wash" | "tint" | "glow" | "faint";

export interface Mark {
  d: string;
  tone: Tone;
  /** Set on fine shading, which is stroked at this width; every other mark is a filled shape. */
  line?: number;
}

const STEP = 20;
/** A bend sharper than this (radians) is a corner. */
const CORNER = 0.6;
const fmt = (n: number) => String(Math.round(n * 10) / 10);
const at = ([x, y]: Pt) => `${fmt(x)} ${fmt(y)}`;
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Points along an elliptical arc, in degrees (0 = right, 90 = down). */
export function arc(cx: number, cy: number, rx: number, ry: number, from = 0, to = 360): Pt[] {
  const steps = Math.max(3, Math.ceil(Math.abs(to - from) / 24));
  return Array.from({ length: steps + 1 }, (_, i): Pt => {
    const a = rad(from + ((to - from) * i) / steps);
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
}

export const rect = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** Moves, scales and turns points: turn first, then scale, then move. */
export function place(pts: readonly Pt[], dx: number, dy: number, scale = 1, turn = 0): Pt[] {
  const c = Math.cos(rad(turn)) * scale;
  const s = Math.sin(rad(turn)) * scale;
  return pts.map(([x, y]): Pt => [x * c - y * s + dx, x * s + y * c + dy]);
}

/** Adds points so no gap is longer than STEP. */
function resample(pts: readonly Pt[]): Pt[] {
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const n = Math.max(1, Math.round(dist(pts[i - 1], pts[i]) / STEP));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]);
    }
  }
  return out;
}

/** A smooth closed path through the midpoints of `pts`. */
function smoothClosed(pts: readonly Pt[]): string {
  const start = mid(pts[pts.length - 1], pts[0]);
  const curves = pts.map((p, i) => `Q${at(p)} ${at(mid(p, pts[(i + 1) % pts.length]))}`);
  return `M${at(start)}${curves.join("")}Z`;
}

/** A closed path with its corners kept. */
const polygon = (pts: readonly Pt[]) => `M${pts.map(at).join("L")}Z`;

/** Where the line y = `y` crosses a polygon's edges, left to right. */
function crossings(rings: readonly (readonly Pt[])[], y: number): number[] {
  const xs: number[] = [];
  for (const ring of rings) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      if (a[1] <= y !== b[1] <= y) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    });
  }
  return xs.sort((a, b) => a - b);
}

/** The inside of `rings` (outer outline plus holes) cut into parallel lines. */
function scan(rings: readonly (readonly Pt[])[], angle: number, gap: number, offset: number): [Pt, Pt][] {
  const turned = rings.map((r) => place(r, 0, 0, 1, -angle));
  const ys = turned.flat().map((p) => p[1]);
  const lines: [Pt, Pt][] = [];
  for (let y = Math.min(...ys) + offset * gap; y < Math.max(...ys); y += gap) {
    const xs = crossings(turned, y);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const [a, b] = place([[xs[i], y], [xs[i + 1], y]], 0, 0, 1, angle);
      lines.push([a, b]);
    }
  }
  return lines;
}

export class Pen {
  readonly marks: Mark[] = [];

  constructor(
    private readonly rng: Rng,
    /** Overall line weight; 1 suits a drawing about 180 units tall. */
    private readonly weight = 1,
  ) {}

  /** Nudges points off the true line by a slow wave plus a little shake. */
  private wander(pts: readonly Pt[], amount: number): Pt[] {
    const p1 = this.rng.range(0, 6.28);
    const p2 = this.rng.range(0, 6.28);
    return pts.map(([x, y], i): Pt => [
      x + amount * (Math.sin(i * 0.7 + p1) * 0.8 + this.rng.range(-0.5, 0.5)),
      y + amount * (Math.cos(i * 0.6 + p2) * 0.8 + this.rng.range(-0.5, 0.5)),
    ]);
  }

  /** A ribbon of ink along `pts`: thin where the pen lands and lifts, fuller between. */
  private ribbon(pts: readonly Pt[], width: number): string {
    const left: Pt[] = [];
    const right: Pt[] = [];
    const press = this.rng.range(0, 6.28);
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const len = dist(a, b) || 1;
      const t = i / (pts.length - 1);
      const swell = 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, t * 1.1 - 0.02))) ** 0.5 || 0.45;
      const half = (width / 2) * swell * (1 + 0.22 * Math.sin(i * 0.9 + press));
      const nx = (-(b[1] - a[1]) / len) * half;
      const ny = ((b[0] - a[0]) / len) * half;
      left.push([p[0] + nx, p[1] + ny]);
      right.unshift([p[0] - nx, p[1] - ny]);
    });
    const side = (s: readonly Pt[]) =>
      s.slice(1, -1).map((p, i) => `Q${at(p)} ${at(i === s.length - 3 ? s[s.length - 1] : mid(p, s[i + 2]))}`).join("");
    if (pts.length < 3) return polygon([...left, ...right]);
    return `M${at(left[0])}${side(left)}L${at(right[0])}${side(right)}Z`;
  }

  private add(d: string, tone: Tone): this {
    this.marks.push({ d, tone });
    return this;
  }

  /** One flowing stroke through the points. */
  stroke(pts: readonly Pt[], width = 3, tone: Tone = "ink", wobble = 0.8): this {
    return this.add(this.ribbon(this.wander(resample(pts), wobble), width * this.weight), tone);
  }

  /** A round outline: one stroke that runs past where it began, as a hand does. */
  loop(pts: readonly Pt[], width = 3, tone: Tone = "ink"): this {
    const start = this.rng.int(0, pts.length - 2);
    const ring = [...pts.slice(start, -1), ...pts.slice(0, start)];
    return this.stroke([...ring, ring[0], ring[1]], width, tone);
  }

  /** Flat colour. Colour laid by hand misses the outline a little, so washes are shifted. */
  fill(pts: readonly Pt[], tone: Tone, shift: Pt = [0, 0], round = false): this {
    const moved = place(pts, shift[0], shift[1]);
    return this.add(round ? smoothClosed(moved) : polygon(moved), tone);
  }

  /** Parallel shading lines cut to an outline (and its holes). */
  hatch(rings: readonly (readonly Pt[])[], angle = 60, gap = 7, width = 1.3, tone: Tone = "ink"): this {
    const d = scan(rings, angle, gap, this.rng.range(0.3, 0.9)).map(([a, b]) => {
      const len = dist(a, b);
      if (len < 3) return "";
      const on = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const bow = this.rng.range(-1, 1);
      const [mx, my] = on(0.5);
      const start = on(this.rng.range(0, Math.min(0.2, 3 / len)));
      const end = on(1 - this.rng.range(0, Math.min(0.25, 7 / len)));
      return `M${at(start)}Q${at([mx + bow, my - bow])} ${at(end)}`;
    });
    this.marks.push({ d: d.join(""), tone, line: Math.round(width * this.weight * 100) / 100 });
    return this;
  }

  /**
   * Marker colour inside an outline and its holes: laid a little off
   * register, with the odd sliver of paper where two strokes didn't meet.
   */
  marker(rings: readonly (readonly Pt[])[], angle: number, tone: Tone, shift: Pt = [0, 0]): this {
    const moved = rings.map((r) => place(r, shift[0], shift[1]));
    this.add(moved.map(polygon).join(""), tone);
    return this.hatch(moved, angle, this.rng.range(19, 27), 1.5, "paper");
  }

  /** An outline with its own corners: each run between corners is one stroke, curved runs in a single sweep. */
  outline(pts: readonly Pt[], width = 3, tone: Tone = "ink"): this {
    const n = pts.length;
    const turn = (i: number) => {
      const [a, b, c] = [pts[(i + n - 1) % n], pts[i % n], pts[(i + 1) % n]];
      const t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
      return Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
    };
    const corners = pts.map((_, i) => i).filter((i) => turn(i) > CORNER);
    if (corners.length < 2) return this.loop([...pts, pts[0]], width, tone);
    const d = corners.map((from, k) => {
      const to = corners[(k + 1) % corners.length] + (k + 1 === corners.length ? n : 0);
      const run = Array.from({ length: to - from + 1 }, (_, i) => pts[(from + i) % n]);
      return this.ribbon(this.wander(resample(this.overshoot(run)), 0.8), width * this.weight);
    });
    return this.add(d.join(""), tone);
  }

  /** Runs a stroke a touch past both its ends, as a quick hand does. */
  private overshoot(run: readonly Pt[]): Pt[] {
    const past = (a: Pt, b: Pt): Pt => {
      const k = this.rng.range(0.5, 3) / (dist(a, b) || 1);
      return [a[0] + (a[0] - b[0]) * k, a[1] + (a[1] - b[1]) * k];
    };
    const last = run.length - 1;
    return [past(run[0], run[1]), ...run.slice(1, last), past(run[last], run[last - 1])];
  }
}
