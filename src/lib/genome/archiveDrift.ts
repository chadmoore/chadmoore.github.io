/**
 * Archive drift — starts the live drift animation on a frozen archive
 * page, which ships without the app's JavaScript.
 *
 * scripts/archive-design.ts bundles src/lib/genome/archiveDriftEntry.ts
 * (which calls bootArchiveDrift) into /archive/_media/drift.js and adds
 * that one script to each archived day, so past designs move just like
 * they did live, with today's tuning.
 */
import { startDrift } from "./driftAnimation";
import { GENOME_META_NAME } from "./freeze";
import type { ArchiveEntry } from "./archive";

/** Line weight for pages archived before canvases carried data-drift-weight. */
export function fallbackWeight(species: string): number {
  // PosterHome draws its hero art at weight 2.5; every other style at 1.
  return species === "poster" ? 2.5 : 1;
}

function readEntry(doc: Document): ArchiveEntry | null {
  const content = doc.querySelector(`meta[name="${GENOME_META_NAME}"]`)?.getAttribute("content");
  if (!content) return null;
  try {
    return JSON.parse(content) as ArchiveEntry;
  } catch {
    return null;
  }
}

/**
 * Starts the drift on every hero canvas of an archived page. Returns how
 * many started. Archive thumbnails load pages with ?still and stay still,
 * so a page of cards never has several animations running at once.
 */
export function bootArchiveDrift(doc: Document, search = ""): number {
  if (new URLSearchParams(search).has("still")) return 0;
  const entry = readEntry(doc);
  if (!entry) return 0;
  const canvases = Array.from(doc.querySelectorAll<HTMLCanvasElement>('[data-testid="hero-art"] canvas'));
  for (const canvas of canvases) {
    const weight = Number(canvas.dataset.driftWeight) || fallbackWeight(entry.species);
    startDrift(canvas, { seed: entry.seed, accentHue: entry.accentHue, chroma: entry.chroma, weight });
  }
  return canvases.length;
}
