/**
 * Style rotation — which species a day is born into, from ROTATION_START.
 *
 * Days are dealt in rounds. Each round is every living species once, in
 * a seeded shuffled order, so within a round no style returns until all
 * the others have had a turn. Across the boundary, a style from the end
 * of one round waits at least minGap days (a bit over half a round)
 * before it shows again.
 *
 * Stable history: a round's pool is fixed by the species living on the
 * round's first day. A species added later joins the next round, and a
 * retired one leaves at the next round, so adding or retiring a style
 * never changes a day already dealt.
 *
 * New styles get seen soon: in the first round a species belongs to, it
 * goes before the returning ones (newest first; several added the same
 * day go in seeded order).
 *
 * Pure and deterministic; depends only on the date and SPECIES.
 */
import { createRng } from "./prng";
import { livingSpecies, SPECIES, type Species, type SpeciesId } from "./species";

/** First day dealt by the rotation. Earlier days use the older weighted pick. */
export const ROTATION_START = "2027-01-02";

const DAY_MS = 24 * 60 * 60 * 1000;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const dayMs = (day: string) => Date.parse(`${day}T00:00:00Z`);

export interface Round {
  /** ISO date of the round's first day. */
  start: string;
  /** Species in the order the round deals them, one per day. */
  order: SpeciesId[];
}

/** Seeded Fisher–Yates shuffle (doesn't touch the input). */
function shuffle<T>(items: readonly T[], seed: string): T[] {
  const rng = createRng(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const noon = (day: string) => new Date(`${day}T12:00:00Z`);
const byId = (a: Species, b: Species) => a.id.localeCompare(b.id);

/** Newcomers, newest first; those added the same day in seeded order. */
function orderNewcomers(newcomers: Species[], seed: string): Species[] {
  const days = [...new Set(newcomers.map((s) => s.added))].sort().reverse();
  return days.flatMap((day) =>
    shuffle(
      newcomers.filter((s) => s.added === day),
      `${seed}|new|${day}`,
    ),
  );
}

/**
 * Deals one round. Species that weren't in the round before (for the
 * first round: that weren't living the day before ROTATION_START) go
 * first, so a new style shows up within days of being added.
 */
function dealRound(start: string, previous: Round | null, all: readonly Species[]): Round {
  const pool = [...livingSpecies(noon(start), all)].sort(byId);
  const before = previous
    ? new Set(previous.order)
    : new Set(livingSpecies(new Date(noon(start).getTime() - DAY_MS), all).map((s) => s.id));
  const seed = `round|${start}`;
  const newcomers = orderNewcomers(
    pool.filter((s) => !before.has(s.id)),
    seed,
  );
  const rest = shuffle(
    pool.filter((s) => before.has(s.id)),
    seed,
  );
  return { start, order: spaceOut([...newcomers, ...rest].map((s) => s.id), previous) };
}

/** Fewest days between two showings of a style, for a pool of `size`: a bit over half a round. */
export function minGap(size: number): number {
  return Math.min(size, Math.floor(size / 2) + 1);
}

/**
 * Fills the round day by day with the first style in `preferred` that
 * has been away at least minGap days, so styles from the end of one
 * round don't come straight back at the start of the next. Always
 * completes: each style's earliest allowed day is within the round.
 */
function spaceOut(preferred: SpeciesId[], previous: Round | null): SpeciesId[] {
  const gap = minGap(preferred.length);
  const lastSeen = new Map(previous?.order.map((id, i) => [id, i - previous.order.length]) ?? []);
  const left = [...preferred];
  const order: SpeciesId[] = [];
  for (let day = 0; day < preferred.length; day++) {
    const ready = left.findIndex((id) => !lastSeen.has(id) || day - (lastSeen.get(id) as number) >= gap);
    order.push(...left.splice(ready, 1));
  }
  return order;
}

/** Every round from ROTATION_START through the one containing `date`. `all` is for tests. */
export function roundsThrough(date: Date, all: readonly Species[] = SPECIES): Round[] {
  const target = dayMs(date.toISOString().slice(0, 10));
  const rounds: Round[] = [];
  let start = dayMs(ROTATION_START);
  while (start <= target) {
    const round = dealRound(isoDay(start), rounds[rounds.length - 1] ?? null, all);
    rounds.push(round);
    start += round.order.length * DAY_MS;
  }
  return rounds;
}

/** The species the rotation deals for a day on or after ROTATION_START. */
export function rotationSpecies(date: Date, all: readonly Species[] = SPECIES): SpeciesId {
  const day = date.toISOString().slice(0, 10);
  if (day < ROTATION_START) throw new Error(`rotation starts ${ROTATION_START}; got ${day}`);
  const rounds = roundsThrough(date, all);
  const round = rounds[rounds.length - 1];
  return round.order[(dayMs(day) - dayMs(round.start)) / DAY_MS];
}

/** The next `days` days of the rotation from `from` (inclusive), for previews and docs. */
export function upcoming(from: Date, days: number, all: readonly Species[] = SPECIES): { day: string; species: SpeciesId }[] {
  const start = dayMs(from.toISOString().slice(0, 10));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start + i * DAY_MS + 12 * 60 * 60 * 1000);
    return { day: isoDay(d.getTime()), species: rotationSpecies(d, all) };
  });
}
