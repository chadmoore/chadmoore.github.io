/**
 * Tests for src/lib/genome/archiveDrift.ts — starting the live drift on
 * an archived page, which has no React.
 */
import { bootArchiveDrift, fallbackWeight } from "@/lib/genome/archiveDrift";
import { startDrift } from "@/lib/genome/driftAnimation";
import { genomeMetaContent, GENOME_META_NAME } from "@/lib/genome/freeze";
import type { ArchiveEntry } from "@/lib/genome/archive";

jest.mock("@/lib/genome/driftAnimation", () => ({ startDrift: jest.fn(() => () => undefined) }));
const start = startDrift as jest.Mock;

const entry: ArchiveEntry = {
  day: "2026-12-21",
  folder: "2026-12-21",
  generation: 303,
  species: "poster",
  speciesName: "Poster",
  id: "c0ffee",
  seed: "2026-12-21|post",
  scheme: "dark",
  hue: 20,
  accentHue: 300,
  chroma: 0.2,
  radiusRem: 0,
  displayFont: "unbounded",
};

function page(e: ArchiveEntry | null, canvases: string) {
  document.head.innerHTML = e ? `<meta name="${GENOME_META_NAME}">` : "";
  if (e) document.head.querySelector("meta")!.setAttribute("content", genomeMetaContent(e));
  document.body.innerHTML = `<div data-testid="hero-art">${canvases}</div><canvas id="other"></canvas>`;
}

beforeEach(() => start.mockClear());

describe("bootArchiveDrift", () => {
  it("starts the drift on each hero canvas with the day's genome", () => {
    page(entry, '<canvas data-drift-weight="2.5"></canvas>');
    expect(bootArchiveDrift(document)).toBe(1);
    expect(start).toHaveBeenCalledWith(document.querySelector('[data-testid="hero-art"] canvas'), {
      seed: entry.seed,
      accentHue: entry.accentHue,
      chroma: entry.chroma,
      weight: 2.5,
    });
  });

  it("falls back to the style's weight on pages archived before the weight was stamped", () => {
    page(entry, "<canvas></canvas>");
    bootArchiveDrift(document);
    expect(start.mock.calls[0][1].weight).toBe(2.5);
    page({ ...entry, species: "aurora" }, "<canvas></canvas>");
    bootArchiveDrift(document);
    expect(start.mock.calls[1][1].weight).toBe(1);
  });

  it("stays still inside archive thumbnails (?still)", () => {
    page(entry, "<canvas></canvas>");
    expect(bootArchiveDrift(document, "?still")).toBe(0);
    expect(start).not.toHaveBeenCalled();
  });

  it("does nothing on a page without a genome stamp", () => {
    page(null, "<canvas></canvas>");
    expect(bootArchiveDrift(document)).toBe(0);
    expect(start).not.toHaveBeenCalled();
  });
});

describe("fallbackWeight", () => {
  it("matches the heavier lines Poster draws", () => {
    expect(fallbackWeight("poster")).toBe(2.5);
    expect(fallbackWeight("terminal")).toBe(1);
  });
});
