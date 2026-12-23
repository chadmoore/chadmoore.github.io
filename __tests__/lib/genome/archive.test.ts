/**
 * Tests for src/lib/genome/archive.ts — the daily design archive ledger.
 */
import {
  addEntry,
  archiveHref,
  entryFromGenome,
  folderFor,
  parseManifest,
  type ArchiveEntry,
} from "@/lib/genome/archive";
import type { Genome } from "@/lib/genome/genome";

const genome: Genome = {
  seed: "2026-12-23|iteration-with-agents",
  species: "editorial",
  scheme: "auto",
  id: "a1b2c3",
  generation: 305,
  hue: 286.9,
  accentHue: 106.9,
  chroma: 0.117,
  radiusRem: 0,
  displayFont: "instrument",
  tint: null,
};

function entry(day: string, id: string, folder = day): ArchiveEntry {
  return { ...entryFromGenome({ ...genome, id }, day), folder };
}

describe("entryFromGenome", () => {
  it("records the day, the species name and every trait", () => {
    const result = entryFromGenome(genome, "2026-12-23");
    expect(result).toEqual({
      day: "2026-12-23",
      folder: "2026-12-23",
      generation: 305,
      species: "editorial",
      speciesName: "Editorial",
      id: "a1b2c3",
      seed: "2026-12-23|iteration-with-agents",
      scheme: "auto",
      hue: 286.9,
      accentHue: 106.9,
      chroma: 0.117,
      radiusRem: 0,
      displayFont: "instrument",
    });
  });

  it("marks entries rebuilt after the day when asked", () => {
    expect(entryFromGenome(genome, "2026-12-21", { rebuilt: true }).rebuilt).toBe(true);
  });
});

describe("folderFor", () => {
  it("uses the bare day when the day is new", () => {
    expect(folderFor([], entry("2026-12-23", "a1b2c3"))).toBe("2026-12-23");
  });

  it("reuses the day's folder for the same genome", () => {
    const manifest = [entry("2026-12-23", "a1b2c3")];
    expect(folderFor(manifest, entry("2026-12-23", "a1b2c3"))).toBe("2026-12-23");
  });

  it("keeps a second look from the same day in its own folder", () => {
    const manifest = [entry("2026-12-23", "a1b2c3")];
    expect(folderFor(manifest, entry("2026-12-23", "ffeedd"))).toBe("2026-12-23-ffeedd");
  });
});

describe("addEntry", () => {
  it("adds a new day newest first", () => {
    const manifest = [entry("2026-12-21", "111111"), entry("2026-12-22", "222222")];
    const result = addEntry(manifest, entry("2026-12-23", "333333"));
    expect(result.map((e) => e.folder)).toEqual(["2026-12-23", "2026-12-22", "2026-12-21"]);
  });

  it("replaces the entry for the same genome rather than duplicating it", () => {
    const manifest = [entry("2026-12-23", "a1b2c3")];
    const result = addEntry(manifest, { ...entry("2026-12-23", "a1b2c3"), rebuilt: true });
    expect(result).toHaveLength(1);
    expect(result[0].rebuilt).toBe(true);
  });

  it("keeps both looks when a day changed genome", () => {
    const manifest = [entry("2026-12-23", "a1b2c3")];
    const result = addEntry(manifest, entry("2026-12-23", "ffeedd"));
    expect(result.map((e) => e.folder)).toEqual(["2026-12-23-ffeedd", "2026-12-23"]);
  });

  it("does not change the manifest it was given", () => {
    const manifest = [entry("2026-12-22", "222222")];
    addEntry(manifest, entry("2026-12-23", "333333"));
    expect(manifest).toHaveLength(1);
  });
});

describe("parseManifest", () => {
  it("reads entries from JSON", () => {
    const json = JSON.stringify({ entries: [entry("2026-12-22", "222222")] });
    expect(parseManifest(json).map((e) => e.folder)).toEqual(["2026-12-22"]);
  });

  it("drops malformed entries", () => {
    const json = JSON.stringify({ entries: [{ day: "nope" }, entry("2026-12-22", "222222"), null] });
    expect(parseManifest(json)).toHaveLength(1);
  });

  it("rejects folders that could escape the archive directory", () => {
    const json = JSON.stringify({ entries: [{ ...entry("2026-12-22", "222222"), folder: "../evil" }] });
    expect(parseManifest(json)).toEqual([]);
  });

  it("returns an empty list for invalid JSON", () => {
    expect(parseManifest("{not json")).toEqual([]);
  });

  it("returns an empty list when entries is missing", () => {
    expect(parseManifest("{}")).toEqual([]);
  });
});

describe("archiveHref", () => {
  it("points at the frozen page for a folder", () => {
    expect(archiveHref("2026-12-23")).toBe("/archive/2026-12-23");
  });
});
