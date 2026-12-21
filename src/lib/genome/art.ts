/**
 * Generative art — pure functions that turn seeds into SVG path data.
 *
 *   flowField(seed)   → long, gently curving lines for the homepage hero
 *   sigil(slug, tags) → a small radial glyph unique to each blog post
 *
 * Both run at build time inside server components, so the art ships
 * as static SVG with zero client JavaScript.
 */
import { createRng, type Rng } from "./prng";
import { topicOf, TOPIC_HUES } from "./topics";

export interface FlowFieldOptions {
  width: number;
  height: number;
  lines: number;
  /** Points per line. */
  steps?: number;
}

export interface Sigil {
  hue: number | null;
  paths: string[];
}

const fmt = (n: number) => n.toFixed(1);
/** Whole-pixel coordinates keep the shipped SVG small. */
const int = (n: number) => String(Math.round(n));

/** A smooth pseudo-noise angle field built from a few seeded sine waves. */
function makeAngleField(rng: Rng): (x: number, y: number) => number {
  const waves = Array.from({ length: 3 }, () => ({
    fx: rng.range(0.002, 0.008),
    fy: rng.range(0.002, 0.008),
    phase: rng.range(0, Math.PI * 2),
    amp: rng.range(0.6, 1.4),
  }));
  const base = rng.range(0, Math.PI * 2);
  return (x, y) =>
    base + waves.reduce((sum, w) => sum + w.amp * Math.sin(x * w.fx + y * w.fy + w.phase), 0);
}

/** Traces one line through the field until it leaves the canvas or runs out of steps. */
function traceLine(rng: Rng, field: (x: number, y: number) => number, opts: Required<FlowFieldOptions>): string {
  let x = rng.range(0, opts.width);
  let y = rng.range(0, opts.height);
  const stepLength = Math.max(opts.width, opts.height) / (opts.steps * 1.5);
  const points = [`M${int(x)} ${int(y)}`];
  for (let i = 0; i < opts.steps; i++) {
    const angle = field(x, y);
    x += Math.cos(angle) * stepLength;
    y += Math.sin(angle) * stepLength;
    if (x < 0 || y < 0 || x > opts.width || y > opts.height) break;
    points.push(`L${int(x)} ${int(y)}`);
  }
  // A line that leaves on its first step still needs a second point.
  if (points.length === 1) {
    points.push(`L${int(Math.min(opts.width, Math.max(0, x)))} ${int(Math.min(opts.height, Math.max(0, y)))}`);
  }
  return points.join(" ");
}

/** Seeded angle field, shared by the static hero art and the live drift layer. */
export function createAngleField(seed: string): (x: number, y: number) => number {
  return makeAngleField(createRng(`field|${seed}`));
}

/** Generates flow-field line paths for a seed. */
export function flowField(seed: string, options: FlowFieldOptions): string[] {
  const opts: Required<FlowFieldOptions> = { steps: 36, ...options };
  const rng = createRng(`flow|${seed}`);
  const field = makeAngleField(rng);
  return Array.from({ length: opts.lines }, () => traceLine(rng, field, opts));
}

/** Point on a circle centred in the 100×100 sigil box. */
function polar(radius: number, angle: number): string {
  return `${fmt(50 + radius * Math.cos(angle))} ${fmt(50 + radius * Math.sin(angle))}`;
}

/** A closed polygon ring with seeded wobble. */
function ring(rng: Rng, radius: number, sides: number, rotation: number): string {
  const pts = Array.from({ length: sides }, (_, i) => {
    const r = radius * rng.range(0.82, 1);
    return polar(r, rotation + (i / sides) * Math.PI * 2);
  });
  return `M${pts.join(" L")} Z`;
}

/** Generates a post's sigil: nested rings plus a few spokes. */
export function sigil(slug: string, tags: string[]): Sigil {
  const rng = createRng(`sigil|${slug}`);
  const topic = topicOf(tags);
  const sides = rng.int(3, 8);
  const rotation = rng.range(0, Math.PI * 2);
  const ringCount = rng.int(1, 3);

  const paths = Array.from({ length: ringCount }, (_, i) =>
    ring(rng, 44 - i * rng.range(9, 14), sides + i * rng.int(0, 2), rotation + i * 0.3),
  );
  const spokes = rng.int(0, sides);
  for (let i = 0; i < spokes; i++) {
    const angle = rotation + (i / Math.max(spokes, 1)) * Math.PI * 2;
    paths.push(`M${polar(rng.range(4, 12), angle)} L${polar(rng.range(24, 40), angle)}`);
  }

  return { hue: topic ? TOPIC_HUES[topic] : null, paths };
}
