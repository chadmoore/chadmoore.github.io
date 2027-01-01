/**
 * Design species — whole-site styles the genome chooses between.
 *
 * The genome no longer just recolours one layout: each generation is
 * born into a species, and the species decides the homepage composition,
 * the colour scheme, the type families, corner radii, chroma and page
 * background. Traits inside a species still mutate from the seed, so two
 * "bento" days never look identical.
 *
 * Keeping it current: every species carries the date it was added, and
 * a species older than RETIRE_AFTER_DAYS (or past its `retired` date)
 * drops out. From ROTATION_START the daily pick is a rotation
 * (rotation.ts): no style returns until the others have had a turn.
 * pickSpecies below is the older weighted pick, kept so days before the
 * rotation rebuild exactly as they were.
 *
 * New species normally arrive through the monthly species scout
 * (docs/species-scout.md), which opens a pull request.
 */
import type { Rng } from "./prng";

export const SPECIES_IDS = [
  "editorial",
  "bento",
  "terminal",
  "aurora",
  "poster",
  "swiss",
  "brutal",
  "index",
  "split",
  "blueprint",
  "sketchbook",
] as const;
export type SpeciesId = (typeof SPECIES_IDS)[number];

export const DISPLAY_FONTS = ["geist", "grotesk", "serif", "instrument", "unbounded", "mono"] as const;
export type DisplayFont = (typeof DISPLAY_FONTS)[number];

export type Scheme = "auto" | "light" | "dark";
export type Backdrop = "grain" | "mesh" | "grid" | "aurora" | "drafting" | "none";
/**
 * Ambient motion a species opts into. "lines" draws the slow drifting
 * lines over the hero art (src/lib/genome/driftAnimation.ts). Leave
 * `motion` out and the style stays still: nothing inherits the lines.
 * Motion native to one style (a caret, a slow colour field) lives in that
 * style's own CSS or component instead.
 */
export type SpeciesMotion = "lines";

export interface Species {
  id: SpeciesId;
  name: string;
  /** One line on what the style is, for the footer and the README. */
  description: string;
  /** ISO date the species joined the pool. Never backdate it: that would change past days. */
  added: string;
  /**
   * ISO date the species left the rotation. Retire a species by setting
   * this rather than deleting it, so days before it left are unchanged.
   */
  retired?: string;
  /** Every species follows the visitor's light or dark setting ("auto"), with a designed look for each. */
  scheme: Scheme;
  fonts: readonly DisplayFont[];
  radius: readonly number[];
  chroma: readonly [number, number];
  backdrop: Backdrop;
  /** Only styles whose idea is motion declare it; see SpeciesMotion. */
  motion?: SpeciesMotion;
}

/** Date the first five species joined the pool. */
const FIRST_GENERATION = "2026-12-21";
/** Date the second five joined, with the light and dark looks and the rotation. */
const SECOND_GENERATION = "2027-01-02";

export const SPECIES: readonly Species[] = [
  {
    id: "editorial",
    name: "Editorial",
    description: "Magazine-scale serif type on a fine grid, set on grained paper",
    added: FIRST_GENERATION,
    scheme: "auto",
    fonts: ["instrument", "serif"],
    radius: [0, 0.125],
    chroma: [0.1, 0.15],
    backdrop: "grain",
  },
  {
    id: "bento",
    name: "Bento",
    description: "A dense grid of rounded tiles over a soft colour mesh",
    added: FIRST_GENERATION,
    scheme: "auto",
    fonts: ["geist", "grotesk"],
    radius: [1, 1.25, 1.5],
    chroma: [0.13, 0.19],
    backdrop: "mesh",
  },
  {
    id: "terminal",
    name: "Terminal",
    description: "Monospace, hard edges and a single bright accent on a faint grid",
    added: FIRST_GENERATION,
    scheme: "auto",
    fonts: ["mono"],
    radius: [0],
    chroma: [0.17, 0.22],
    backdrop: "grid",
  },
  {
    id: "aurora",
    name: "Aurora",
    description: "Glass panels floating over slow, glowing colour fields",
    added: FIRST_GENERATION,
    scheme: "auto",
    fonts: ["grotesk", "unbounded"],
    radius: [1, 1.25, 1.5],
    chroma: [0.15, 0.2],
    backdrop: "aurora",
    // Drifting light is the idea of this style, so it alone keeps the lines.
    motion: "lines",
  },
  {
    id: "poster",
    name: "Poster",
    description: "Oversized type over a full-bleed generated artwork",
    added: FIRST_GENERATION,
    scheme: "auto",
    fonts: ["unbounded", "grotesk"],
    radius: [0, 0.25],
    chroma: [0.17, 0.22],
    backdrop: "none",
  },
  {
    id: "swiss",
    name: "Swiss",
    description: "International-style grid: flush-left type, numbered columns and one strong rule",
    added: SECOND_GENERATION,
    scheme: "auto",
    fonts: ["geist", "grotesk"],
    radius: [0],
    chroma: [0.18, 0.23],
    backdrop: "none",
  },
  {
    id: "brutal",
    name: "Neo-brutal",
    description: "Thick outlines, hard offset shadows and flat, loud colour blocks",
    added: SECOND_GENERATION,
    scheme: "auto",
    fonts: ["grotesk", "unbounded"],
    radius: [0, 0.5],
    chroma: [0.17, 0.22],
    backdrop: "none",
  },
  {
    id: "index",
    name: "Index",
    description: "A spec sheet: labelled rows, hairline rules and small monospace captions",
    added: SECOND_GENERATION,
    scheme: "auto",
    fonts: ["geist", "mono"],
    radius: [0],
    chroma: [0.12, 0.17],
    backdrop: "none",
  },
  {
    id: "split",
    name: "Split",
    description: "Two panes: a tinted panel holds the name while the work scrolls beside it",
    added: SECOND_GENERATION,
    scheme: "auto",
    fonts: ["serif", "instrument", "grotesk"],
    radius: [0, 0.75],
    chroma: [0.12, 0.17],
    backdrop: "none",
  },
  {
    id: "blueprint",
    name: "Blueprint",
    description: "Technical drawing on gridded drafting paper, with dimension lines and labelled parts",
    added: SECOND_GENERATION,
    scheme: "auto",
    fonts: ["mono", "grotesk"],
    radius: [0],
    chroma: [0.1, 0.14],
    backdrop: "drafting",
  },
  {
    id: "sketchbook",
    name: "Sketchbook",
    description: "The name in hand-drawn letters on a shelf of ink sketches that change each day",
    // After the rotation's first round was dealt, so no day already planned changes.
    added: "2027-01-03",
    scheme: "auto",
    fonts: ["grotesk", "serif"],
    radius: [0.25, 0.5],
    chroma: [0.16, 0.2],
    backdrop: "none",
  },
];

/** A species stops being picked this long after it was added. */
export const RETIRE_AFTER_DAYS = 365;
/** Age at which a species' pick weight has halved. */
const HALF_LIFE_DAYS = 120;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Pick weight for a species on a given date: newer styles win more often. */
export function speciesWeight(species: Species, date: Date): number {
  const ageDays = (date.getTime() - Date.parse(species.added)) / DAY_MS;
  if (ageDays > RETIRE_AFTER_DAYS) return 0;
  return 0.5 ** (Math.max(ageDays, 0) / HALF_LIFE_DAYS);
}

/** True if a species is in the pool on a date: added by then, not retired, not too old. */
export function isLiving(species: Species, date: Date): boolean {
  const day = date.toISOString().slice(0, 10);
  if (species.added > day) return false;
  if (species.retired && species.retired <= day) return false;
  return speciesWeight(species, date) > 0;
}

/**
 * Species still in the pool on a date. Never empty: before any species
 * was added it is the first generation; if every added one has retired,
 * the newest of them.
 */
export function livingSpecies(date: Date, all: readonly Species[] = SPECIES): Species[] {
  const alive = all.filter((s) => isLiving(s, date));
  if (alive.length > 0) return alive;
  const day = date.toISOString().slice(0, 10);
  const added = all.filter((s) => s.added <= day);
  if (added.length === 0) return all.filter((s) => s.added === FIRST_GENERATION);
  return [...added].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 1);
}

/** Weighted pick of a species, optionally excluding one (e.g. yesterday's). */
export function pickSpecies(rng: Rng, date: Date, exclude?: SpeciesId): Species {
  const pool = livingSpecies(date);
  const candidates = pool.length > 1 ? pool.filter((s) => s.id !== exclude) : pool;
  const weights = candidates.map((s) => Math.max(speciesWeight(s, date), 0.0001));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng.next() * total;
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll < 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

export function getSpecies(id: SpeciesId): Species {
  return SPECIES.find((s) => s.id === id) ?? SPECIES[0];
}
