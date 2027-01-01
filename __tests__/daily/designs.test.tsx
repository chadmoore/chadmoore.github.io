/**
 * Runs the homepage's content contract on every daily design in
 * src/daily/, the way __tests__/app/home.test.tsx does for the styles.
 * A design that drops a word, a link or its artwork fails here.
 */
import { existsSync, readdirSync } from "fs";
import path from "path";
import { render, screen, within } from "@testing-library/react";
import type { ComponentType } from "react";

jest.mock("@/lib/blog", () => ({ getAllPosts: () => [] }));

import type { DailyHomeProps } from "@/components/daily/kit";
import { buildGenome } from "@/lib/genome/genome";
import { cvDisplayLabel, cvSlug, siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";

const DAILY = path.join(process.cwd(), "src", "daily");
const designs = readdirSync(DAILY).filter((id) => existsSync(path.join(DAILY, id, "Home.tsx")));

const genome = buildGenome({ date: new Date("2027-01-05T12:00:00Z"), posts: [], seedOverride: "test" });
const posts = [
  { slug: "test-post", title: "Test Post", date: "2026-02-23", excerpt: "An excerpt.", content: "", tags: ["ai"] },
];

describe.each(designs)("Daily design %s", (id) => {
  let container: HTMLElement;

  beforeEach(async () => {
    const { default: Home } = (await import(`../../src/daily/${id}/Home`)) as { default: ComponentType<DailyHomeProps> };
    ({ container } = render(<Home genome={genome} posts={posts} />));
  });

  it("leads with the name as the only main heading", () => {
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(siteConfig.name);
  });

  it("shows the greeting, tagline and every skill with its description", () => {
    expect(screen.getByText(content.home.greeting)).toBeInTheDocument();
    expect(screen.getByText(siteConfig.tagline)).toBeInTheDocument();
    for (const card of content.home.featureCards) {
      expect(screen.getByText(card.title)).toBeInTheDocument();
      expect(screen.getByText(card.description)).toBeInTheDocument();
    }
  });

  it("links to the other pages", () => {
    expect(screen.getByText("About Me").closest("a")).toHaveAttribute("href", "/about");
    expect(screen.getByText(`View ${cvDisplayLabel}`).closest("a")).toHaveAttribute("href", `/${cvSlug}`);
  });

  it("lists recent posts, each with its sigil", () => {
    expect(screen.getByText("Recent Posts")).toBeInTheDocument();
    const post = screen.getByText("Test Post").closest("a") as HTMLElement;
    expect(post).toHaveAttribute("href", "/blog/test-post");
    expect(post.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });

  it("draws its artwork as SVG, hidden from screen readers", () => {
    const art = screen.getByTestId("hero-art");
    expect(art).toHaveAttribute("aria-hidden", "true");
    expect(art).toHaveAttribute("data-art");
    expect(art.querySelector("svg")).not.toBeNull();
    expect(within(art).queryByRole("link")).toBeNull();
  });

  it("keeps generation info in the footer", () => {
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/Generation/i);
    expect(text).not.toContain(genome.id);
  });
});
