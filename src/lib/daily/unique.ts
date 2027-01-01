/**
 * Is a day's design its own? Compares what two designs say about
 * themselves (design.json). The pictures are compared separately, by the
 * Daily preview workflow (scripts/daily-pictures.ts), because two designs
 * can describe themselves differently and still look the same.
 */
import type { DailyDesign } from "./design";

const STOP_WORDS = new Set(["a", "an", "and", "the", "of", "in", "on", "with", "to", "into", "by", "for"]);

/** The telling words of a phrase, lower case, plurals folded. */
export function keywords(phrase: string): Set<string> {
  const words = phrase.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return new Set(words.filter((w) => !STOP_WORDS.has(w)).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w)));
}

/** Shared share of two word sets, 0 (nothing in common) to 1 (same words). */
export function overlap(a: Set<string>, b: Set<string>): number {
  const shared = [...a].filter((w) => b.has(w)).length;
  const all = new Set([...a, ...b]).size;
  return all === 0 ? 0 : shared / all;
}

/** Distance between two hues on the colour wheel, 0 to 180. */
export function hueGap(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}

const TOO_CLOSE = 0.5;
const MIN_HUE_GAP = 30;

function sameAs(day: DailyDesign, other: DailyDesign): string[] {
  const fields = ["layout", "artwork"] as const;
  const found = fields
    .filter((field) => overlap(keywords(day[field]), keywords(other[field])) >= TOO_CLOSE)
    .map((field) => `${field} "${day[field]}" is too close to ${other.id} (${other.name}): "${other[field]}"`);
  const motifs = overlap(keywords(day.motifs.join(" ")), keywords(other.motifs.join(" ")));
  if (motifs >= TOO_CLOSE) found.push(`shares most of its motifs with ${other.id} (${other.name})`);
  if (day.name.toLowerCase() === other.name.toLowerCase()) found.push(`has the same name as ${other.id}`);
  return found;
}

/**
 * Problems that make a design too close to recent ones. `recent` is
 * newest first and doesn't hold the design itself.
 */
export function uniquenessProblems(day: DailyDesign, recent: readonly DailyDesign[]): string[] {
  const problems = recent.flatMap((other) => sameAs(day, other));
  const last = recent[0];
  if (!last) return problems;
  if (last.displayFont === day.displayFont) problems.push(`uses the same display font as ${last.id} (${last.displayFont})`);
  if (hueGap(last.accentHue, day.accentHue) < MIN_HUE_GAP) {
    problems.push(`its accent hue (${day.accentHue}) is within ${MIN_HUE_GAP} degrees of ${last.id} (${last.accentHue})`);
  }
  return problems;
}
