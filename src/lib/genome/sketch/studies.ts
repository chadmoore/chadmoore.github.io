/**
 * Which drawing goes with which skill in the Sketchbook style.
 *
 * Read from the skill's own title, so the drawing still fits when the
 * cards are edited. A title that matches nothing takes the next drawing
 * that no other card has.
 */
import type { ThingId } from "./things";

const STUDIES: readonly { id: ThingId; about: RegExp }[] = [
  { id: "lock", about: /identity|auth|secur/i },
  { id: "columns", about: /analytic|data|qlik/i },
  { id: "screen", about: /front|react|\bui\b|web/i },
];

/** One drawing per title, in order. */
export function studiesFor(titles: readonly string[]): ThingId[] {
  const matched = titles.map((title) => STUDIES.find((s) => s.about.test(title))?.id);
  const spare = STUDIES.map((s) => s.id).filter((id) => !matched.includes(id));
  return matched.map((id) => id ?? spare.shift() ?? "screen");
}
