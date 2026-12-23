/**
 * Tests for src/app/archive/page.tsx — the design archive page.
 */
import { render, screen } from "@testing-library/react";
import type { ArchiveEntry } from "@/lib/genome/archive";
import { buildGenome } from "@/lib/genome/genome";

const today = new Date("2026-12-23T12:00:00Z");
const todaysGenome = buildGenome({ date: today, posts: [{ slug: "post", tags: [] }] });

jest.mock("@/lib/genome/siteGenome", () => ({
  siteBuildDate: () => today,
  dayOf: (d: Date) => d.toISOString().slice(0, 10),
  getSiteGenome: () => todaysGenome,
}));

const past: ArchiveEntry = {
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

const mockManifest = jest.fn<ArchiveEntry[], []>(() => [past]);
jest.mock("@/lib/genome/archiveManifest", () => ({
  readArchiveManifest: () => mockManifest(),
}));

import ArchivePage from "@/app/archive/page";

describe("ArchivePage", () => {
  it("has a heading", () => {
    render(<ArchivePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Design archive");
  });

  it("lists today's look first, then past days", () => {
    render(<ArchivePage />);
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/archive/2026-12-23", "/archive/2026-12-22"]);
    expect(screen.getByText("Today")).toBeInTheDocument();
  });

  it("counts the generations kept", () => {
    render(<ArchivePage />);
    expect(screen.getByText(/2 designs kept/)).toBeInTheDocument();
  });

  it("still shows today when nothing is archived yet", () => {
    mockManifest.mockReturnValueOnce([]);
    render(<ArchivePage />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByText(/1 design kept/)).toBeInTheDocument();
  });
});
