/**
 * Tests for src/components/PostSigil.tsx
 */
import { render } from "@testing-library/react";
import PostSigil from "@/components/PostSigil";

describe("PostSigil", () => {
  it("renders a decorative SVG", () => {
    const { container } = render(<PostSigil slug="hello" tags={[]} />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("uses the topic hue when the post has a known topic", () => {
    const { container } = render(<PostSigil slug="hello" tags={["ai"]} />);
    expect(container.querySelector("svg")?.getAttribute("style")).toMatch(/oklch/);
  });

  it("falls back to the accent colour when there is no topic", () => {
    const { container } = render(<PostSigil slug="hello" tags={["meta"]} />);
    expect(container.querySelector("svg")).toHaveClass("text-accent");
  });

  it("passes through a size class", () => {
    const { container } = render(<PostSigil slug="hello" tags={[]} className="w-24 h-24" />);
    expect(container.querySelector("svg")).toHaveClass("w-24");
  });
});
