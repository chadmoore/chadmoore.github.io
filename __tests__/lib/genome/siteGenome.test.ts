/**
 * Tests for src/lib/genome/siteGenome.ts
 */
jest.mock("@/lib/blog", () => ({
  getAllPosts: () => [
    { slug: "latest", title: "", date: "", excerpt: "", content: "", tags: ["gaming"] },
  ],
}));

import { dayOf, getSiteGenome, siteBuildDate } from "@/lib/genome/siteGenome";

const day = new Date("2026-12-21T12:00:00Z");

describe("getSiteGenome", () => {
  const original = process.env.GENOME_SEED;
  afterEach(() => {
    process.env.GENOME_SEED = original;
    delete process.env.GENOME_DATE;
  });

  it("seeds from the build day and the newest post", () => {
    delete process.env.GENOME_SEED;
    expect(getSiteGenome(day).seed).toBe("2026-12-21|latest");
  });

  it("reads the topic tint from the posts", () => {
    delete process.env.GENOME_SEED;
    expect(getSiteGenome(day).tint?.counts.gaming).toBe(1);
  });

  it("uses GENOME_SEED when set", () => {
    process.env.GENOME_SEED = "pinned";
    expect(getSiteGenome(day).seed).toBe("pinned");
  });

  it("builds another day's generation when GENOME_DATE is set", () => {
    delete process.env.GENOME_SEED;
    process.env.GENOME_DATE = "2026-12-25";
    expect(getSiteGenome().seed).toBe("2026-12-25|latest");
  });

  it("ignores an unparseable GENOME_DATE", () => {
    delete process.env.GENOME_SEED;
    process.env.GENOME_DATE = "not-a-date";
    expect(getSiteGenome().seed).toMatch(/^\d{4}-\d{2}-\d{2}\|latest$/);
  });
});

describe("siteBuildDate and dayOf", () => {
  afterEach(() => {
    delete process.env.GENOME_DATE;
  });

  it("follows GENOME_DATE when set", () => {
    process.env.GENOME_DATE = "2026-12-25";
    expect(dayOf(siteBuildDate())).toBe("2026-12-25");
  });

  it("falls back to now for an unreadable GENOME_DATE", () => {
    process.env.GENOME_DATE = "not-a-date";
    expect(dayOf(siteBuildDate())).toBe(new Date().toISOString().slice(0, 10));
  });

  it("gives the UTC day of a date", () => {
    expect(dayOf(new Date("2026-12-23T23:30:00Z"))).toBe("2026-12-23");
  });
});
