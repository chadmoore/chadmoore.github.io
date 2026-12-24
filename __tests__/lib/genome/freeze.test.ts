/**
 * Tests for src/lib/genome/freeze.ts — turning a built homepage into a
 * self-contained archived page.
 */
import {
  ARCHIVE_DRIFT_SCRIPT,
  freezePage,
  genomeMetaContent,
  GENOME_META_NAME,
  readGenomeMeta,
  withDriftScript,
} from "@/lib/genome/freeze";
import type { ArchiveEntry } from "@/lib/genome/archive";

const entry: ArchiveEntry = {
  day: "2026-12-23",
  folder: "2026-12-23",
  generation: 305,
  species: "editorial",
  speciesName: "Editorial",
  id: "a1b2c3",
  seed: "2026-12-23|post",
  scheme: "auto",
  hue: 286.9,
  accentHue: 106.9,
  chroma: 0.117,
  radiusRem: 0,
  displayFont: "instrument",
};

const built = [
  '<!DOCTYPE html><html lang="en" style="--g-hue:286.9"><head><meta charSet="utf-8"/>',
  '<link rel="preload" href="/_next/static/media/797e-s.p.29207c2f.woff2" as="font" crossorigin="" type="font/woff2"/>',
  '<link rel="preload" as="script" fetchPriority="low" href="/_next/static/chunks/c635.js"/>',
  '<script src="/_next/static/chunks/7526.js" async=""></script>',
  '<style data-precedence="next">@font-face{src:url(/_next/static/media/fef0-s.518e079e.woff2) format("woff2")}body{color:red}</style>',
  '<script type="application/ld+json">{"@type":"Person"}</script>',
  "<script>self.__next_f.push([1,\"</div>\"])\n</script>",
  '</head><body><main><h1>Hello</h1><canvas aria-hidden="true"></canvas></main>',
  '<script src="/_next/static/chunks/c635.js" id="_R_" async=""></script>',
  "</body></html>",
].join("");

describe("freezePage", () => {
  const { html, fonts } = freezePage(built, entry);

  it("removes every script", () => {
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toContain("__next_f");
  });

  it("removes script preloads", () => {
    expect(html).not.toContain('as="script"');
  });

  it("keeps the inlined styles and page markup", () => {
    expect(html).toContain("body{color:red}");
    expect(html).toContain("<h1>Hello</h1>");
    expect(html).toContain('style="--g-hue:286.9"');
  });

  it("points fonts at the archive's own copies and lists them", () => {
    expect(html).toContain("url(/archive/_media/fef0-s.518e079e.woff2)");
    expect(html).toContain('href="/archive/_media/797e-s.p.29207c2f.woff2"');
    expect(html).not.toContain("/_next/static/media/");
    expect(fonts.sort()).toEqual(["797e-s.p.29207c2f.woff2", "fef0-s.518e079e.woff2"]);
  });

  it("asks search engines not to index the copy", () => {
    expect(html).toContain('<meta name="robots" content="noindex"/>');
  });

  it("adds a banner naming the day, generation and species, with links back", () => {
    expect(html).toContain("Archived design");
    expect(html).toContain("Dec 23, 2026");
    expect(html).toContain("Generation 305");
    expect(html).toContain("Editorial");
    expect(html).toContain('href="/archive"');
    expect(html).toContain('href="/"');
    expect(html.indexOf("Archived design")).toBeLessThan(html.indexOf("</body>"));
  });

  it("notes when a day was rebuilt later rather than captured live", () => {
    expect(freezePage(built, { ...entry, rebuilt: true }).html).toContain("rebuilt");
    expect(html).not.toContain("rebuilt");
  });

  it("escapes text it puts in the banner", () => {
    const odd = freezePage(built, { ...entry, speciesName: "<b>x</b>" }).html;
    expect(odd).toContain("&lt;b&gt;x&lt;/b&gt;");
  });
});

describe("genome meta tag", () => {
  it("round-trips an entry through the HTML React would render", () => {
    const content = genomeMetaContent(entry);
    // React escapes attribute values like this.
    const attr = content.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
    const html = `<head><meta name="${GENOME_META_NAME}" content="${attr}"/></head>`;
    expect(readGenomeMeta(html)).toEqual(entry);
  });

  it("returns null when the page has no genome tag", () => {
    expect(readGenomeMeta("<head></head>")).toBeNull();
  });

  it("returns null for a tag that isn't a valid entry", () => {
    expect(readGenomeMeta(`<meta name="${GENOME_META_NAME}" content="{&quot;day&quot;:1}"/>`)).toBeNull();
  });
});

describe("withDriftScript", () => {
  const page = "<html><head></head><body><h1>Hi</h1></body></html>";

  it("adds the archive's drift script just before </body>", () => {
    expect(withDriftScript(page)).toBe(
      `<html><head></head><body><h1>Hi</h1><script src="${ARCHIVE_DRIFT_SCRIPT}" defer></script></body></html>`,
    );
  });

  it("adds it only once, however often a page is published", () => {
    expect(withDriftScript(withDriftScript(page))).toBe(withDriftScript(page));
  });

  it("serves the script from the archive's own media folder", () => {
    expect(ARCHIVE_DRIFT_SCRIPT).toBe("/archive/_media/drift.js");
  });
});
