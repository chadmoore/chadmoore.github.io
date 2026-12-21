/**
 * The Genome — one seed, one look.
 *
 * At build time the site grows a "genome" from:
 *   - the UTC day of the build (so a daily rebuild = a new generation)
 *   - the newest post's slug (so every new post triggers a mutation)
 *   - the topics of recent posts (which pull the hue toward AI / sci-fi / gaming)
 *
 * The genome becomes a handful of CSS custom properties on <html>.
 * globals.css derives the whole OKLCH palette, the corner radius and
 * the display typeface from them. No runtime JavaScript required.
 *
 * Set GENOME_SEED to pin a look (handy for screenshots and debugging).
 */
import { createRng, hashString } from "./prng";
import { topicTint, type Tagged, type TopicTint } from "./topics";

/** Display typefaces the genome can choose between (see layout.tsx). */
export const DISPLAY_FONTS = ["geist", "grotesk", "serif", "mono"] as const;
export type DisplayFont = (typeof DISPLAY_FONTS)[number];

/** Day zero: the first post went up. */
const EPOCH_MS = Date.UTC(2026, 1, 21);
const DAY_MS = 24 * 60 * 60 * 1000;

/** How far a strong topic tint can pull the seeded hue (0..1). */
const MAX_TINT_PULL = 0.65;

/** Display font token → next/font CSS variable. */
const FONT_VARIABLES: Record<DisplayFont, string> = {
  geist: "var(--font-geist-sans)",
  grotesk: "var(--font-space-grotesk)",
  serif: "var(--font-fraunces)",
  mono: "var(--font-geist-mono)",
};

export interface GenomePost extends Tagged {
  slug: string;
}

export interface GenomeInput {
  date: Date;
  /** Posts, newest first. */
  posts: GenomePost[];
  seedOverride?: string;
}

export interface Genome {
  seed: string;
  /** Short hex fingerprint of the seed, for display. */
  id: string;
  generation: number;
  /** Base hue for surfaces and text (OKLCH degrees). */
  hue: number;
  /** Hue for links, buttons and art. */
  accentHue: number;
  /** Accent chroma (OKLCH). */
  chroma: number;
  radiusRem: number;
  displayFont: DisplayFont;
  tint: TopicTint | null;
}

/** Whole days since the first post. */
export function generationNumber(date: Date): number {
  return Math.floor((date.getTime() - EPOCH_MS) / DAY_MS);
}

/** Pulls hue `from` toward `to` along the shorter arc by fraction `t`. */
function lerpHue(from: number, to: number, t: number): number {
  const delta = ((to - from + 540) % 360) - 180;
  return (from + delta * t + 360) % 360;
}

const round = (n: number, places: number) => Number(n.toFixed(places));

/** Grows a genome from the build inputs. Pure and deterministic. */
export function buildGenome({ date, posts, seedOverride }: GenomeInput): Genome {
  const day = date.toISOString().slice(0, 10);
  const seed = seedOverride ?? `${day}|${posts[0]?.slug ?? "void"}`;
  const rng = createRng(seed);
  const tint = topicTint(posts.slice(0, 8));

  const seededHue = rng.range(0, 360);
  const hue = tint ? lerpHue(seededHue, tint.hue, tint.strength * MAX_TINT_PULL) : seededHue;
  const accentOffset = rng.pick([0, 30, 150, 180, 210]);

  return {
    seed,
    id: hashString(seed).toString(16).padStart(8, "0").slice(0, 6),
    generation: generationNumber(date),
    hue: round(hue, 1),
    accentHue: round((hue + accentOffset) % 360, 1),
    chroma: round(rng.range(0.11, 0.19), 3),
    radiusRem: rng.pick([0.125, 0.25, 0.5, 0.75, 1, 1.25]),
    displayFont: rng.pick(DISPLAY_FONTS),
    tint,
  };
}

/** The CSS custom properties globals.css derives the theme from. */
export function genomeCssVars(genome: Genome): Record<string, string> {
  return {
    "--g-hue": String(genome.hue),
    "--g-accent-hue": String(genome.accentHue),
    "--g-chroma": String(genome.chroma),
    "--g-radius": `${genome.radiusRem}rem`,
    "--g-display": FONT_VARIABLES[genome.displayFont],
  };
}
