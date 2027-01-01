/**
 * Turns the measurements of a daily design (scripts/daily-pictures.ts)
 * into a verdict that reads the same for both who make it: what must be
 * fixed, and what only deserves a look.
 */
export interface Likeness {
  label: string;
  /** 0 (nothing alike) to 1 (the same picture). */
  alike: number;
}

export interface Measured {
  id: string;
  /** The commit that was built and photographed. */
  commit: string;
  pageBytes: number;
  pageLimit: number;
  /** Share of the artwork's pixels that change in a few seconds. */
  motion: number;
  motionWhenReduced: number;
  /** Pixels the page is wider than a phone. */
  phoneOverflow: number;
  lowContrast: string[];
  outsideRequests: string[];
  errors: string[];
  hasArt: boolean;
  /** Likeness to each recent look, closest first. */
  pages: Likeness[];
  arts: Likeness[];
}

export interface Report extends Measured {
  /** Must be fixed before the design can run. */
  problems: string[];
  /** Worth a look, and for a person or an AI to judge. */
  notes: string[];
}

/**
 * Above this the first screens count as the same page. Measured on the
 * first 12 days: two days of one style were 65% alike or more, days of
 * different styles 32% or less.
 */
export const SAME_PAGE = 0.5;
/**
 * Above this two artworks count as the same picture. It catches a copy,
 * not one way of drawing used twice with another seed (two flow-line
 * days measure 10 to 20%), so sheet-art.jpg still needs an eye.
 */
export const SAME_ART = 0.5;
/** Less change than this in a few seconds reads as a still picture. */
const BARELY_MOVES = 0.0005;
/** More change than this is no longer subtle. */
const BUSY = 0.2;

/** Pairs labels with likenesses, closest first. */
export function closest(labels: readonly string[], values: readonly number[]): Likeness[] {
  return labels
    .map((label, i) => ({ label, alike: Number((values[i] ?? 0).toFixed(3)) }))
    .sort((a, b) => b.alike - a.alike);
}

const percent = (n: number) => `${(n * 100).toFixed(n < 0.01 ? 2 : 0)}%`;
const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

const tooAlike = (what: string, looks: readonly Likeness[], limit: number): string[] =>
  looks.filter((l) => l.alike >= limit).map((l) => `The ${what} looks like ${l.label} (${percent(l.alike)} alike)`);

export function judge(m: Measured): Report {
  const problems = [
    ...tooAlike("page", m.pages, SAME_PAGE),
    ...tooAlike("artwork", m.arts, SAME_ART),
    ...(m.hasArt ? [] : ["No artwork shows on the first screen on desktop"]),
    ...(m.motionWhenReduced > BARELY_MOVES ? ["It keeps moving when the visitor asked for reduced motion"] : []),
    ...(m.phoneOverflow > 0 ? [`On a phone the page is ${m.phoneOverflow} px too wide`] : []),
    ...m.outsideRequests.map((url) => `It loads something from outside the site: ${url}`),
    ...m.errors.map((text) => `The page logs an error: ${text}`),
    ...m.lowContrast.map((text) => `Text is hard to read, ${text}`),
    ...(m.pageBytes > m.pageLimit ? [`The page weighs ${kb(m.pageBytes)}; the limit is ${kb(m.pageLimit)}`] : []),
  ];
  const notes = [
    ...(m.motion < BARELY_MOVES ? ["The artwork barely moves. Fine only if the idea calls for a still picture."] : []),
    ...(m.motion > BUSY ? [`${percent(m.motion)} of the artwork changes within seconds. Chad asked for subtle.`] : []),
  ];
  return { ...m, problems, notes };
}

const bullet = (text: string) => `- ${text}`;
const list = (items: readonly string[], none: string) => (items.length > 0 ? items : [none]).map(bullet).join("\n");

export function reportMarkdown(r: Report): string {
  const looks = (items: readonly Likeness[]) => list(items.slice(0, 5).map((l) => `${l.label}: ${percent(l.alike)}`), "nothing to compare with");
  const verdict = r.problems.length === 0 ? "no problems found" : `${r.problems.length} to fix`;
  return [
    `# ${r.id}: ${verdict}`,
    "## To fix",
    list(r.problems, "nothing"),
    "## To judge",
    list(r.notes, "nothing"),
    "## Closest pages",
    looks(r.pages),
    "## Closest artworks",
    looks(r.arts),
    "## Measurements",
    `- Page weight: ${kb(r.pageBytes)}`,
    `- Artwork that changes within seconds: ${percent(r.motion)}`,
    "",
  ].join("\n\n");
}
