/**
 * The Genome — one seed, one look.
 *
 * At build time the site grows a "genome" from:
 *   - the UTC day of the build (so a daily rebuild = a new generation)
 *   - the newest post's slug (so every new post triggers a mutation)
 *   - the topics of recent posts (which pull the hue toward AI / sci-fi / gaming)
 *
 * First it picks a design species (see species.ts and rotation.ts): a
 * whole-site style with its own homepage composition and type, dealt in
 * rounds so no style repeats until the others have had a turn. Then it mutates
 * colour, radius and typeface within that species' ranges.
 *
 * The genome becomes CSS custom properties and data attributes on <html>.
 * globals.css derives the OKLCH palette, radius, typeface and backdrop
 * from them. No runtime JavaScript required.
 *
 * Set GENOME_SEED to pin a look (handy for screenshots and debugging).
 */
import { createRng, hashString } from "./prng";
import { topicTint, type Tagged, type TopicTint } from "./topics";
import { getSpecies, pickSpecies, type DisplayFont, type Scheme, type SpeciesId } from "./species";
import { ROTATION_START, rotationSpecies } from "./rotation";

export { DISPLAY_FONTS, type DisplayFont } from "./species";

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
  instrument: "var(--font-instrument-serif)",
  unbounded: "var(--font-unbounded)",
  mono: "var(--font-geist-mono)",
};

/** How many days back the "never repeat yesterday's species" chain looks. */
const SPECIES_MEMORY_DAYS = 6;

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
  /** Whole-site style this generation was born into. */
  species: SpeciesId;
  /** Colour scheme the species asks for ("auto" follows the OS). */
  scheme: Scheme;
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
  /** Set when the day has a design of its own (src/daily/<id>/) instead of a style from the rotation. */
  daily?: { id: string; name: string };
}

/** What the look is called: the day's own design, or the style from the rotation. */
export function genomeName(genome: Genome): string {
  return genome.daily?.name ?? getSpecies(genome.species).name;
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

const daySeed = (date: Date, slug: string) => `${date.toISOString().slice(0, 10)}|${slug}`;

/** Species for a day: the rotation from ROTATION_START, the older weighted chain before it. */
function speciesFor(date: Date, slug: string): SpeciesId {
  if (date.toISOString().slice(0, 10) >= ROTATION_START) return rotationSpecies(date);
  return speciesForDay(date, slug, SPECIES_MEMORY_DAYS);
}

/**
 * Older pick (before ROTATION_START): chained so it never repeats the previous day's.
 * `depth` bounds how far back the chain is followed.
 */
function speciesForDay(date: Date, slug: string, depth: number): SpeciesId {
  const rng = createRng(`species|${daySeed(date, slug)}`);
  if (depth === 0) return pickSpecies(rng, date).id;
  const yesterday = new Date(date.getTime() - DAY_MS);
  return pickSpecies(rng, date, speciesForDay(yesterday, slug, depth - 1)).id;
}

/** Grows a genome from the build inputs. Pure and deterministic. */
export function buildGenome({ date, posts, seedOverride }: GenomeInput): Genome {
  const slug = posts[0]?.slug ?? "void";
  const seed = seedOverride ?? daySeed(date, slug);
  const rng = createRng(seed);
  const tint = topicTint(posts.slice(0, 8));
  const species = getSpecies(
    seedOverride ? pickSpecies(createRng(`species|${seed}`), date).id : speciesFor(date, slug),
  );

  const seededHue = rng.range(0, 360);
  const hue = tint ? lerpHue(seededHue, tint.hue, tint.strength * MAX_TINT_PULL) : seededHue;
  const accentOffset = rng.pick([0, 30, 150, 180, 210]);

  return {
    seed,
    species: species.id,
    scheme: species.scheme,
    id: hashString(seed).toString(16).padStart(8, "0").slice(0, 6),
    generation: generationNumber(date),
    hue: round(hue, 1),
    accentHue: round((hue + accentOffset) % 360, 1),
    chroma: round(rng.range(species.chroma[0], species.chroma[1]), 3),
    radiusRem: rng.pick(species.radius),
    displayFont: rng.pick(species.fonts),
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
