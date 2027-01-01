/**
 * Tests for the Homepage component.
 */
import { render, screen } from "@testing-library/react";

// Mock next/link
jest.mock("next/link", () => {
  return function MockLink({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  };
});

// Isolate component behavior tests from content.json changes:
// mock siteConfig with projects enabled regardless of what content.json says.
jest.mock("@/lib/siteConfig", () => {
  const actual =
    jest.requireActual<typeof import("@/lib/siteConfig")>("@/lib/siteConfig");
  return {
    ...actual,
    siteConfig: {
      ...actual.siteConfig,
      sections: { ...actual.siteConfig.sections, projects: true },
    },
  };
});

// Mock the blog module to avoid filesystem access
jest.mock("@/lib/blog", () => ({
  getAllPosts: () => [
    {
      slug: "test-post",
      title: "Test Post",
      date: "2026-02-23",
      excerpt: "A test excerpt.",
      content: "Test content",
      tags: ["test"],
    },
  ],
}));

import { cvDisplayLabel, cvSlug, siteConfig } from "@/lib/siteConfig";
import content from "../../content/content.json";
import type { ContentData } from "../../src/lib/contentData";

const typedContent = content as unknown as ContentData;

import { getSpecies, SPECIES_IDS, type SpeciesId } from "@/lib/genome/species";
import fs from "fs";
import path from "path";
import { buildGenome } from "@/lib/genome/genome";

// Pin the genome to one species at a time so every composition is tested.
let mockSpecies: SpeciesId = "editorial";
jest.mock("@/lib/genome/siteGenome", () => ({
  getSiteGenome: () => ({
    ...buildGenome({ date: new Date("2026-12-21T12:00:00Z"), posts: [], seedOverride: "test" }),
    species: mockSpecies,
  }),
}));

import Home from "@/app/page";

/** Each style's own artwork (data-art on its hero-art). Unique per style; only Aurora's is the flow lines. */
const ARTWORK: Record<SpeciesId, string> = {
  editorial: "halftone",
  bento: "truchet",
  terminal: "glyphs",
  aurora: "flow",
  poster: "cutouts",
  swiss: "shapes",
  brutal: "stickers",
  index: "plot",
  split: "contours",
  blueprint: "drawing",
  sketchbook: "shelf",
};

describe("artworks", () => {
  it("are all different", () => {
    expect(new Set(Object.values(ARTWORK)).size).toBe(SPECIES_IDS.length);
  });

  it("never borrow the flow lines outside Aurora", () => {
    const dir = path.join(process.cwd(), "src/components");
    const files = [
      ...fs.readdirSync(path.join(dir, "species")).map((f) => path.join(dir, "species", f)),
      ...fs.readdirSync(path.join(dir, "art")).map((f) => path.join(dir, "art", f)),
    ].filter((f) => !/AuroraHome|shared\.tsx/.test(f));
    for (const file of files) {
      expect([file, /HeroArt|GenerativeHero|DriftLayer|flowField/.test(fs.readFileSync(file, "utf8"))]).toEqual([file, false]);
    }
  });
});


describe.each(SPECIES_IDS)("Homepage (%s species)", (species) => {
  beforeEach(() => {
    mockSpecies = species;
  });

  it("renders the site name", () => {
    render(<Home />);
    expect(screen.getByText(siteConfig.name)).toBeInTheDocument();
  });

  it("renders the tagline", () => {
    render(<Home />);
    expect(
      screen.getByText(siteConfig.tagline)
    ).toBeInTheDocument();
  });

  it('renders the "About Me" CTA link', () => {
    render(<Home />);
    const aboutLink = screen.getByText("About Me");
    expect(aboutLink).toBeInTheDocument();
    expect(aboutLink.closest("a")).toHaveAttribute("href", "/about");
  });

  it(`renders the "View ${cvDisplayLabel}" CTA link`, () => {
    render(<Home />);
    const cvLink = screen.getByText(`View ${cvDisplayLabel}`);
    expect(cvLink).toBeInTheDocument();
    expect(cvLink.closest("a")).toHaveAttribute("href", `/${cvSlug}`);
  });

  it("renders all feature cards from content", () => {
    render(<Home />);
    for (const card of typedContent.home.featureCards) {
      expect(screen.getByText(card.title)).toBeInTheDocument();
    }
  });

  it("renders recent blog posts section when posts exist", () => {
    render(<Home />);
    expect(screen.getByText("Recent Posts")).toBeInTheDocument();
    expect(screen.getByText("Test Post")).toBeInTheDocument();
  });

  it('renders "View Projects" link when projects section is enabled', () => {
    render(<Home />);
    expect(screen.getByText("View Projects")).toBeInTheDocument();
  });

  it("renders the generative hero backdrop", () => {
    render(<Home />);
    expect(screen.getByTestId("hero-art").querySelector("svg")).not.toBeNull();
  });

  it("draws its own artwork, and only Aurora uses the flow lines", () => {
    render(<Home />);
    const art = screen.getByTestId("hero-art").getAttribute("data-art");
    expect(art).toBe(ARTWORK[species]);
  });

  it("draws the moving lines only if the style declares them", () => {
    render(<Home />);
    const canvas = screen.getByTestId("hero-art").querySelector("canvas");
    if (getSpecies(species).motion === "lines") expect(canvas).not.toBeNull();
    else expect(canvas).toBeNull();
  });

  it("renders the same name once, as the page heading", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(siteConfig.name);
  });

  it("shows generation info only in one small, text-only style label (or not at all)", () => {
    const genome = buildGenome({ date: new Date("2026-12-21T12:00:00Z"), posts: [], seedOverride: "test" });
    const { container } = render(<Home />);
    const labels = container.querySelectorAll("[data-generation-label]");
    expect(labels.length).toBeLessThanOrEqual(1);
    labels.forEach((label) => {
      expect(label.children).toHaveLength(0);
      expect((label.textContent ?? "").length).toBeLessThanOrEqual(40);
    });
    const rest = container.cloneNode(true) as HTMLElement;
    rest.querySelectorAll("[data-generation-label]").forEach((el) => el.remove());
    const text = rest.textContent ?? "";
    expect(text).not.toMatch(/Generation/i);
    expect(text).not.toContain(genome.id);
    expect(text).not.toMatch(new RegExp(`(?<!\\d)${genome.generation}(?!\\d)`));
  });

  it("gives each recent post a generated sigil", () => {
    render(<Home />);
    const link = screen.getByText("Test Post").closest("a");
    expect(link?.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });
});

describe("Aurora species hero", () => {
  beforeEach(() => {
    mockSpecies = "aurora";
  });

  it("has no generation badge above the name", () => {
    render(<Home />);
    expect(screen.queryByText(/Generation/)).toBeNull();
  });
});

describe("Bento species skills row", () => {
  beforeEach(() => {
    mockSpecies = "bento";
  });

  it("has no generation tile beside the skill cards", () => {
    render(<Home />);
    expect(screen.queryByText(/Generation/)).toBeNull();
    expect(screen.queryByText(/^genome /)).toBeNull();
  });

  it("gives the skill cards a full-width row of their own, one column each", () => {
    render(<Home />);
    const row = screen.getByTestId("bento-skills");
    expect(row.querySelectorAll("article")).toHaveLength(typedContent.home.featureCards.length);
    expect(row.className).toContain("md:col-span-4");
    expect(row.className).toContain(`md:grid-cols-${typedContent.home.featureCards.length}`);
  });
});

describe("Sketchbook species", () => {
  beforeEach(() => {
    mockSpecies = "sketchbook";
  });

  it("keeps the name as real heading text beside the drawn letters", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1, name: siteConfig.name })).toBeInTheDocument();
    expect(screen.getByTestId("hero-art")).toHaveAttribute("aria-hidden", "true");
  });

  it("draws a wide shelf and a tall one for phones", () => {
    render(<Home />);
    expect(screen.getByTestId("hero-art").querySelectorAll("svg")).toHaveLength(2);
  });

  it("gives every skill a study", () => {
    const { container } = render(<Home />);
    expect(container.querySelectorAll("article [data-art='study'] svg")).toHaveLength(typedContent.home.featureCards.length);
  });
});
