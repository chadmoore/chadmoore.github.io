/**
 * Design archive step — runs in the deploy workflow right after the build.
 *
 *   npx tsx scripts/archive-design.ts [--out out] [--archive .design-archive] [--rebuilt]
 *
 * Reads the day's genome stamp from out/index.html, freezes that page
 * (see src/lib/genome/freeze.ts), saves it with its fonts and an updated
 * manifest.json into the archive folder (a checkout of the
 * `design-archive` branch), then copies the whole archive into
 * out/archive so it ships with the site.
 *
 * --rebuilt marks the entry as rebuilt later (GENOME_DATE backfills)
 * rather than captured on the day.
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { basename, join, resolve } from "path";
import { addEntry, serializeManifest, type ArchiveEntry } from "../src/lib/genome/archive";
import { MANIFEST_FILE, readArchiveManifest } from "../src/lib/genome/archiveManifest";
import { freezePage, readGenomeMeta } from "../src/lib/genome/freeze";

export interface ArchiveOptions {
  /** The static export folder (out/). */
  outDir: string;
  /** The archive checkout. */
  archiveDir: string;
  rebuilt?: boolean;
}

const MEDIA_DIR = "_media";

function copyFonts(outDir: string, archiveDir: string, fonts: string[]): void {
  const target = join(archiveDir, MEDIA_DIR);
  mkdirSync(target, { recursive: true });
  for (const font of fonts) {
    const from = join(outDir, "_next", "static", "media", font);
    const to = join(target, font);
    if (existsSync(from) && !existsSync(to)) copyFileSync(from, to);
  }
}

/** Freezes the build's homepage into the archive. Returns the saved entry. */
export function archiveBuild({ outDir, archiveDir, rebuilt = false }: ArchiveOptions): ArchiveEntry {
  const html = readFileSync(join(outDir, "index.html"), "utf8");
  const stamped = readGenomeMeta(html);
  if (!stamped) throw new Error("out/index.html has no genome stamp; was it built by this site's layout?");

  const manifest = addEntry(readArchiveManifest(archiveDir), rebuilt ? { ...stamped, rebuilt: true } : stamped);
  const saved = manifest.find((e) => e.day === stamped.day && e.id === stamped.id) as ArchiveEntry;
  const frozen = freezePage(html, saved);

  mkdirSync(archiveDir, { recursive: true });
  writeFileSync(join(archiveDir, `${saved.folder}.html`), frozen.html);
  copyFonts(outDir, archiveDir, frozen.fonts);
  writeFileSync(join(archiveDir, MANIFEST_FILE), serializeManifest(manifest));

  cpSync(archiveDir, join(outDir, "archive"), {
    recursive: true,
    filter: (src) => basename(src) !== ".git",
  });
  return saved;
}

function argValue(args: string[], name: string, fallback: string): string {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const saved = archiveBuild({
    outDir: resolve(argValue(args, "--out", "out")),
    archiveDir: resolve(argValue(args, "--archive", process.env.DESIGN_ARCHIVE_DIR || ".design-archive")),
    rebuilt: args.includes("--rebuilt"),
  });
  console.log(`Archived generation ${saved.generation} (${saved.speciesName}) as /archive/${saved.folder}`);
}
