/**
 * Archive drift — starts the live drift animation on a frozen archive
 * page, which ships without the app's JavaScript.
 *
 * scripts/archive-design.ts bundles src/lib/genome/archiveDriftEntry.ts
 * (which calls bootArchiveDrift) into /archive/_media/drift.js and adds
 * that one script to each archived day. Days whose style declares motion
 * "lines" move with today's tuning; every other day stays still.
 */
import { startDrift } from "./driftAnimation";
import { GENOME_META_NAME } from "./freeze";
import { getSpecies, type SpeciesId } from "./species";
import { ROTATION_START } from "./rotation";
import type { ArchiveEntry } from "./archive";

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
  if (new URLSearchParams(search).has("still")) {
    doc.documentElement.dataset.still = "";
    return 0;
  }
  const entry = readEntry(doc);
  if (!entry) return 0;
  const genome = { seed: entry.seed, accentHue: entry.accentHue, chroma: entry.chroma };
  // Days archived before each style had its own artwork really had the lines, so they keep them.
  // Later days of styles without the lines keep only the colour drift.
  const hadLines = entry.day < ROTATION_START || getSpecies(entry.species as SpeciesId).motion === "lines";
  if (!hadLines) {
    startDrift(null, genome);
    return 0;
  }
  const canvases = Array.from(doc.querySelectorAll<HTMLCanvasElement>('[data-testid="hero-art"] canvas'));
  for (const canvas of canvases) {
    startDrift(canvas, { ...genome, weight: Number(canvas.dataset.driftWeight) || 1 });
  }
  return canvases.length;
}
