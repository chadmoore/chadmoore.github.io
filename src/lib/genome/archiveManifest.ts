/**
 * Reads the design archive's ledger at build time.
 *
 * In CI the deploy workflow checks out the `design-archive` branch into
 * .design-archive before building, so the /archive page can list every
 * past generation. Locally there's usually no archive, and the page just
 * shows today. Server-only.
 */
import fs from "fs";
import path from "path";
import { parseManifest, type ArchiveEntry } from "./archive";

export const MANIFEST_FILE = "manifest.json";

/** Where the archive is checked out: DESIGN_ARCHIVE_DIR, or .design-archive. */
export function archiveDir(): string {
  return process.env.DESIGN_ARCHIVE_DIR || path.join(process.cwd(), ".design-archive");
}

export function readArchiveManifest(dir: string = archiveDir()): ArchiveEntry[] {
  const file = path.join(dir, MANIFEST_FILE);
  if (!fs.existsSync(file)) return [];
  return parseManifest(fs.readFileSync(file, "utf8"));
}
