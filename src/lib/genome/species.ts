/**
 * Design species — whole-site styles the genome chooses between.
 *
 * The genome no longer just recolours one layout: each generation is
 * born into a species, and the species decides the homepage composition,
 * the colour scheme, the type families, corner radii, chroma and page
 * background. Traits inside a species still mutate from the seed, so two
 * "bento" days never look identical.
 *
 * Keeping it current: every species carries the date it was added.
 * Newer species are picked more often, and a species older than
 * RETIRE_AFTER_DAYS drops out, so the site keeps drifting toward the
 * newest styles as fresh species are added to this list.
 *
 * New species normally arrive through the monthly species scout
 * (docs/species-scout.md), which opens a pull request.
 */
import type { Rng } from "./prng";

export const SPECIES_IDS = ["editorial", "bento", "terminal", "aurora", "poster"] as const;
export type SpeciesId = (typeof SPECIES_IDS)[number];

export const DISPLAY_FONTS = ["geist", "grotesk", "serif", "instrument", "unbounded", "mono"] as const;
export type DisplayFont = (typeof DISPLAY_FONTS)[number];

export type Scheme = "auto" | "light" | "dark";
export type Backdrop = "grain" | "mesh" | "grid" | "aurora" | "none";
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
  /** ISO date the species joined the pool. */
  added: string;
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
    description: "Monospace, hard edges and a single neon accent on a dark grid",
    added: FIRST_GENERATION,
    scheme: "dark",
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
    scheme: "dark",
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
    scheme: "light",
    fonts: ["unbounded", "grotesk"],
    radius: [0, 0.25],
    chroma: [0.17, 0.22],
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

/** Species still in the pool on a date. Never empty: falls back to the newest. */
export function livingSpecies(date: Date): Species[] {
  const alive = SPECIES.filter((s) => speciesWeight(s, date) > 0);
  if (alive.length > 0) return alive;
  return [...SPECIES].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 1);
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
