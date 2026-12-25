/**
 * Tests for src/app/layout.tsx — the root layout.
 */
import { renderToStaticMarkup } from "react-dom/server";

jest.mock("next/font/google", () => {
  const font = (variable: string) => () => ({ variable, className: variable, style: { fontFamily: variable } });
  return {
    Geist: font("font-geist"),
    Geist_Mono: font("font-geist-mono"),
    Space_Grotesk: font("font-space-grotesk"),
    Fraunces: font("font-fraunces"),
    Instrument_Serif: font("font-instrument-serif"),
    Unbounded: font("font-unbounded"),
  };
});
jest.mock("@/app/globals.css", () => ({}));
jest.mock("@/components/Header", () => () => null);
jest.mock("@/components/Footer", () => () => null);
jest.mock("@/lib/blog", () => ({ getAllPosts: () => [] }));

import RootLayout from "@/app/layout";

describe("RootLayout", () => {
  const html = renderToStaticMarkup(<RootLayout>{null}</RootLayout>);
  const htmlTag = /<html[^>]*>/.exec(html)?.[0] ?? "";

  // The genome sets --g-display on <html> to var(--font-…); that only
  // resolves if the font variables are defined on <html> too, not on <body>.
  it("defines every font variable on <html>, where the genome's display face reads them", () => {
    for (const variable of ["font-geist", "font-geist-mono", "font-space-grotesk", "font-fraunces", "font-instrument-serif", "font-unbounded"]) {
      expect(htmlTag).toContain(variable);
    }
  });

  it("sets the genome's display face on <html>", () => {
    expect(htmlTag).toContain("--g-display:var(--font-");
  });
});
