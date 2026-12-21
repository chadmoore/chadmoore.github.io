/**
 * Tests for src/components/DriftLayer.tsx
 */
import { render } from "@testing-library/react";
import DriftLayer from "@/components/DriftLayer";

function mockReducedMotion(reduce: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: reduce && query.includes("reduce"),
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }),
  });
}

describe("DriftLayer", () => {
  afterEach(() => {
    document.documentElement.style.removeProperty("--drift");
  });

  it("sets the --drift hue offset on the document", () => {
    mockReducedMotion(false);
    render(<DriftLayer seed="abc" accentHue={200} chroma={0.15} />);
    expect(document.documentElement.style.getPropertyValue("--drift")).not.toBe("");
  });

  it("renders a decorative canvas", () => {
    mockReducedMotion(false);
    const { container } = render(<DriftLayer seed="abc" accentHue={200} chroma={0.15} />);
    expect(container.querySelector("canvas")).toHaveAttribute("aria-hidden", "true");
  });

  it("does not animate when the visitor prefers reduced motion", () => {
    mockReducedMotion(true);
    const raf = jest.spyOn(window, "requestAnimationFrame");
    render(<DriftLayer seed="abc" accentHue={200} chroma={0.15} />);
    expect(raf).not.toHaveBeenCalled();
    raf.mockRestore();
  });

  it("still sets the colour drift under reduced motion", () => {
    mockReducedMotion(true);
    render(<DriftLayer seed="abc" accentHue={200} chroma={0.15} />);
    expect(document.documentElement.style.getPropertyValue("--drift")).not.toBe("");
  });
});
