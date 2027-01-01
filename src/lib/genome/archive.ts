/**
 * The design archive — a ledger of every generation the site has shown.
 *
 * Each day's build grows a new genome (see genome.ts), and species retire
 * after a year, so an old look can't be recomputed later. Instead, every
 * deploy freezes that day's homepage (see freeze.ts) and records its
 * genome here. The ledger lives in manifest.json on the `design-archive`
 * branch; the /archive page lists it.
 *
 * A day normally has one entry, stored as /archive/<day>. If the look
 * changes during a day (a new post re-seeds the genome), the second look
 * is kept too, as /archive/<day>-<genome id>.
 *
 * Pure functions only; reading the manifest from disk is archiveManifest.ts.
 */
import { genomeName, type Genome } from "./genome";
import { type DisplayFont, type Scheme, type SpeciesId } from "./species";

export interface ArchiveEntry {
  /** UTC day the look was live, YYYY-MM-DD. */
  day: string;
  /** File name (without .html) under /archive. */
  folder: string;
  generation: number;
  /** "daily" for a day with a design of its own. */
  species: SpeciesId | "daily";
  /** Kept by name, since a species may later be deleted from the code. */
  speciesName: string;
  id: string;
  seed: string;
  scheme: Scheme;
  hue: number;
  accentHue: number;
  chroma: number;
  radiusRem: number;
  displayFont: DisplayFont;
  /** True when the page was rebuilt after the day rather than captured live. */
  rebuilt?: boolean;
}

export interface EntryOptions {
  rebuilt?: boolean;
}

/** Safe file names only: a day, optionally followed by a genome id. */
const FOLDER_PATTERN = /^\d{4}-\d{2}-\d{2}(-[0-9a-f]{1,16})?$/;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function entryFromGenome(genome: Genome, day: string, options: EntryOptions = {}): ArchiveEntry {
  const entry: ArchiveEntry = {
    day,
    folder: day,
    generation: genome.generation,
    species: genome.daily ? "daily" : genome.species,
    speciesName: genomeName(genome),
    id: genome.id,
    seed: genome.seed,
    scheme: genome.scheme,
    hue: genome.hue,
    accentHue: genome.accentHue,
    chroma: genome.chroma,
    radiusRem: genome.radiusRem,
    displayFont: genome.displayFont,
  };
  return options.rebuilt ? { ...entry, rebuilt: true } : entry;
}

/** Where an entry belongs, given what the archive already holds. */
export function folderFor(manifest: readonly ArchiveEntry[], entry: ArchiveEntry): string {
  const sameDay = manifest.filter((e) => e.day === entry.day);
  const sameLook = sameDay.find((e) => e.id === entry.id);
  if (sameLook) return sameLook.folder;
  return sameDay.length === 0 ? entry.day : `${entry.day}-${entry.id}`;
}

const newestFirst = (a: ArchiveEntry, b: ArchiveEntry) => b.folder.localeCompare(a.folder);

/** Adds (or refreshes) an entry. Returns a new list, newest first. */
export function addEntry(manifest: readonly ArchiveEntry[], entry: ArchiveEntry): ArchiveEntry[] {
  const folder = folderFor(manifest, entry);
  const others = manifest.filter((e) => e.folder !== folder);
  return [...others, { ...entry, folder }].sort(newestFirst);
}

function isEntry(value: unknown): value is ArchiveEntry {
  if (typeof value !== "object" || value === null) return false;
  const e = value as Partial<ArchiveEntry>;
  return (
    typeof e.day === "string" &&
    DAY_PATTERN.test(e.day) &&
    typeof e.folder === "string" &&
    FOLDER_PATTERN.test(e.folder) &&
    typeof e.generation === "number" &&
    typeof e.speciesName === "string" &&
    typeof e.id === "string" &&
    typeof e.hue === "number" &&
    typeof e.accentHue === "number" &&
    typeof e.chroma === "number"
  );
}

/** Reads manifest.json text. Anything malformed is skipped, never thrown. */
export function parseManifest(json: string): ArchiveEntry[] {
  try {
    const data = JSON.parse(json) as { entries?: unknown };
    if (!Array.isArray(data.entries)) return [];
    return data.entries.filter(isEntry).sort(newestFirst);
  } catch {
    return [];
  }
}

/** The manifest file's contents for a list of entries. */
export function serializeManifest(entries: readonly ArchiveEntry[]): string {
  return `${JSON.stringify({ entries }, null, 2)}\n`;
}

export function archiveHref(folder: string): string {
  return `/archive/${folder}`;
}
