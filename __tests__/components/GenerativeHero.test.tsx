/**
 * Tests for src/components/GenerativeHero.tsx
 */
import { render } from "@testing-library/react";
import GenerativeHero from "@/components/GenerativeHero";

describe("GenerativeHero", () => {
  it("renders a decorative SVG hidden from assistive tech", () => {
    const { container } = render(<GenerativeHero seed="abc" />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("draws one path per flow line", () => {
    const { container } = render(<GenerativeHero seed="abc" lines={9} />);
    expect(container.querySelectorAll("path")).toHaveLength(9);
  });

  it("draws different art for different seeds", () => {
    const a = render(<GenerativeHero seed="a" lines={2} />).container.innerHTML;
    const b = render(<GenerativeHero seed="b" lines={2} />).container.innerHTML;
    expect(a).not.toBe(b);
  });
});
