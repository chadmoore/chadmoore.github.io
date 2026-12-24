/**
 * Tests for src/components/ArchiveCard.tsx — one past generation in the
 * design archive.
 */
import { render, screen } from "@testing-library/react";
import ArchiveCard from "@/components/ArchiveCard";
import type { ArchiveEntry } from "@/lib/genome/archive";

const entry: ArchiveEntry = {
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

describe("ArchiveCard", () => {
  it("names the day, generation and species", () => {
    render(<ArchiveCard entry={entry} />);
    expect(screen.getByText("Dec 22, 2026")).toBeInTheDocument();
    expect(screen.getByText(/Generation 304/)).toBeInTheDocument();
    expect(screen.getByText("Terminal")).toBeInTheDocument();
  });

  it("links to the frozen page", () => {
    render(<ArchiveCard entry={entry} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/archive/2026-12-22");
  });

  it("previews the frozen page in a lazy, non-interactive frame", () => {
    const { container } = render(<ArchiveCard entry={entry} />);
    const frame = container.querySelector("iframe");
    expect(frame).toHaveAttribute("src", "/archive/2026-12-22?still");
    expect(frame).toHaveAttribute("loading", "lazy");
    expect(frame).toHaveAttribute("tabindex", "-1");
    expect(frame).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps the preview's moving lines still, so a page of cards stays calm", () => {
    const { container } = render(<ArchiveCard entry={entry} />);
    expect(container.querySelector("iframe")?.getAttribute("src")).toMatch(/\?still$/);
  });

  it("shows the day's colours as swatches", () => {
    const { container } = render(<ArchiveCard entry={entry} />);
    const swatches = container.querySelectorAll("[data-swatch]");
    expect(swatches).toHaveLength(2);
    expect((swatches[1] as HTMLElement).style.background).toContain("190");
  });

  it("marks today's look", () => {
    render(<ArchiveCard entry={entry} isToday />);
    expect(screen.getByText("Today")).toBeInTheDocument();
  });

  it("notes a day that was rebuilt later", () => {
    render(<ArchiveCard entry={{ ...entry, rebuilt: true }} />);
    expect(screen.getByText(/Rebuilt/)).toBeInTheDocument();
  });
});
