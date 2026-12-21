/**
 * Seeded randomness — the site's DNA polymerase.
 *
 * Everything generative on the site flows from a string seed through
 * these two functions, so the same seed always grows the same design.
 * FNV-1a turns the seed into 32 bits; mulberry32 turns those bits into
 * a fast, good-enough stream of numbers. Not crypto. Just art.
 */

/** Seeded random number generator with a few convenience helpers. */
export interface Rng {
  /** Float in [0, 1). */
  next: () => number;
  /** Float in [min, max). */
  range: (min: number, max: number) => number;
  /** Integer in [min, max], inclusive. */
  int: (min: number, max: number) => number;
  /** One element of a non-empty array. */
  pick: <T>(items: readonly T[]) => T;
}

/** FNV-1a 32-bit hash of a string, as an unsigned integer. */
export function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** mulberry32: tiny 32-bit PRNG with a decent distribution. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Creates a deterministic RNG from a string seed. */
export function createRng(seed: string): Rng {
  const next = mulberry32(hashString(seed));
  const range = (min: number, max: number) => min + next() * (max - min);
  return {
    next,
    range,
    int: (min, max) => Math.floor(range(min, max + 1)),
    pick: (items) => items[Math.floor(next() * items.length)],
  };
}
