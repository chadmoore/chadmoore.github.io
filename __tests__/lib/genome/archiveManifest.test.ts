/**
 * @jest-environment node
 */
/**
 * Tests for src/lib/genome/archiveManifest.ts — reading the archive ledger
 * from the checked-out design-archive branch at build time.
 */
jest.mock("fs");
import fs from "fs";
import path from "path";
import { archiveDir, readArchiveManifest } from "@/lib/genome/archiveManifest";

const mockedFs = fs as jest.Mocked<typeof fs>;

const entryJson = {
  day: "2026-12-22",
  folder: "2026-12-22",
  generation: 304,
  species: "terminal",
  speciesName: "Terminal",
  id: "222222",
  seed: "2026-12-22|post",
  scheme: "dark",
  hue: 10,
  accentHue: 190,
  chroma: 0.2,
  radiusRem: 0,
  displayFont: "mono",
};

describe("archiveDir", () => {
  afterEach(() => {
    delete process.env.DESIGN_ARCHIVE_DIR;
  });

  it("defaults to .design-archive in the project", () => {
    expect(archiveDir()).toBe(path.join(process.cwd(), ".design-archive"));
  });

  it("follows DESIGN_ARCHIVE_DIR", () => {
    process.env.DESIGN_ARCHIVE_DIR = "/tmp/archive";
    expect(archiveDir()).toBe("/tmp/archive");
  });
});

describe("readArchiveManifest", () => {
  beforeEach(() => jest.resetAllMocks());

  it("returns nothing when there is no archive yet", () => {
    mockedFs.existsSync.mockReturnValue(false);
    expect(readArchiveManifest("/a")).toEqual([]);
  });

  it("reads manifest.json from the archive folder", () => {
    mockedFs.existsSync.mockReturnValue(true);
    mockedFs.readFileSync.mockReturnValue(JSON.stringify({ entries: [entryJson] }));
    const entries = readArchiveManifest("/a");
    expect(mockedFs.readFileSync).toHaveBeenCalledWith(path.join("/a", "manifest.json"), "utf8");
    expect(entries.map((e) => e.folder)).toEqual(["2026-12-22"]);
  });
});
