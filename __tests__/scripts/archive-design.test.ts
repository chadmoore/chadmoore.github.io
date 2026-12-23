/**
 * @jest-environment node
 */
/**
 * Tests for scripts/archive-design.ts — the deploy step that freezes the
 * day's homepage into the design archive.
 *
 * Like generate-cv-pdf.test.ts, this runs against a throwaway temp
 * directory (never the real out/ or archive) because the script's job is
 * moving files around.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { archiveBuild } from "../../scripts/archive-design";
import { genomeMetaContent, GENOME_META_NAME } from "../../src/lib/genome/freeze";
import type { ArchiveEntry } from "../../src/lib/genome/archive";

const entry: ArchiveEntry = {
  day: "2026-12-23",
  folder: "2026-12-23",
  generation: 305,
  species: "editorial",
  speciesName: "Editorial",
  id: "a1b2c3",
  seed: "2026-12-23|post",
  scheme: "auto",
  hue: 286.9,
  accentHue: 106.9,
  chroma: 0.117,
  radiusRem: 0,
  displayFont: "instrument",
};

const FONT = "fef0-s.518e079e.woff2";

function builtPage(e: ArchiveEntry): string {
  const attr = genomeMetaContent(e).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return (
    `<html><head><meta name="${GENOME_META_NAME}" content="${attr}"/>` +
    `<style>@font-face{src:url(/_next/static/media/${FONT})}</style></head>` +
    '<body><h1>Hi</h1><script src="/_next/static/chunks/a.js"></script></body></html>'
  );
}

let root: string;
let outDir: string;
let archiveDir: string;

function writeBuild(e: ArchiveEntry) {
  mkdirSync(join(outDir, "_next/static/media"), { recursive: true });
  writeFileSync(join(outDir, "index.html"), builtPage(e));
  writeFileSync(join(outDir, "_next/static/media", FONT), "font-bytes");
}

const manifestOf = (dir: string) => JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")).entries;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "archive-design-"));
  outDir = join(root, "out");
  archiveDir = join(root, "archive");
  writeBuild(entry);
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("archiveBuild", () => {
  it("writes the frozen page, its fonts and the manifest into the archive", () => {
    const saved = archiveBuild({ outDir, archiveDir });
    expect(saved.folder).toBe("2026-12-23");
    const page = readFileSync(join(archiveDir, "2026-12-23.html"), "utf8");
    expect(page).toContain("<h1>Hi</h1>");
    expect(page).not.toContain("<script");
    expect(readFileSync(join(archiveDir, "_media", FONT), "utf8")).toBe("font-bytes");
    expect(manifestOf(archiveDir).map((e: ArchiveEntry) => e.folder)).toEqual(["2026-12-23"]);
  });

  it("publishes the whole archive into the site under /archive", () => {
    archiveBuild({ outDir, archiveDir });
    expect(existsSync(join(outDir, "archive", "2026-12-23.html"))).toBe(true);
    expect(existsSync(join(outDir, "archive", "_media", FONT))).toBe(true);
  });

  it("keeps earlier days and adds the new one", () => {
    archiveBuild({ outDir, archiveDir });
    writeBuild({ ...entry, day: "2026-12-24", folder: "2026-12-24", id: "dddddd", generation: 306 });
    archiveBuild({ outDir, archiveDir });
    expect(manifestOf(archiveDir).map((e: ArchiveEntry) => e.folder)).toEqual(["2026-12-24", "2026-12-23"]);
    expect(existsSync(join(outDir, "archive", "2026-12-23.html"))).toBe(true);
  });

  it("keeps a second look from the same day separately", () => {
    archiveBuild({ outDir, archiveDir });
    writeBuild({ ...entry, id: "eeeeee" });
    const saved = archiveBuild({ outDir, archiveDir });
    expect(saved.folder).toBe("2026-12-23-eeeeee");
    expect(existsSync(join(archiveDir, "2026-12-23-eeeeee.html"))).toBe(true);
  });

  it("marks a rebuilt day", () => {
    const saved = archiveBuild({ outDir, archiveDir, rebuilt: true });
    expect(saved.rebuilt).toBe(true);
    expect(readFileSync(join(archiveDir, "2026-12-23.html"), "utf8")).toContain("rebuilt");
  });

  it("does not copy git metadata into the site", () => {
    mkdirSync(join(archiveDir, ".git"), { recursive: true });
    writeFileSync(join(archiveDir, ".git", "HEAD"), "ref");
    archiveBuild({ outDir, archiveDir });
    expect(existsSync(join(outDir, "archive", ".git"))).toBe(false);
  });

  it("fails clearly when the build has no genome stamp", () => {
    writeFileSync(join(outDir, "index.html"), "<html><head></head><body></body></html>");
    expect(() => archiveBuild({ outDir, archiveDir })).toThrow(/genome/);
  });
});
