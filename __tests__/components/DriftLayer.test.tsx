/**
 * Tests for src/components/DriftLayer.tsx
 */
import { render } from "@testing-library/react";
import DriftLayer, { traceColor } from "@/components/DriftLayer";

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

  it("draws no lines when the style is still, but keeps the time-of-day colour", () => {
    mockReducedMotion(false);
    const { container } = render(<DriftLayer seed="abc" accentHue={200} chroma={0.15} lines={false} />);
    expect(container.querySelector("canvas")).toBeNull();
    expect(document.documentElement.style.getPropertyValue("--drift")).not.toBe("");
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

describe("traceColor", () => {
  it("is brighter on dark pages than on light ones", () => {
    const light = Number(traceColor(200, 0.15, 0, false).match(/oklch\(([\d.]+)/)![1]);
    const dark = Number(traceColor(200, 0.15, 0, true).match(/oklch\(([\d.]+)/)![1]);
    expect(dark).toBeGreaterThan(light);
  });

  it("applies the drift to the hue", () => {
    expect(traceColor(200, 0.15, 10, true)).toMatch(/ 210\)$/);
  });

  it("caps chroma", () => {
    expect(traceColor(200, 0.3, 0, true)).toContain(" 0.250 ");
  });
});
