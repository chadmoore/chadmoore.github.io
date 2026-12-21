/**
 * Tests for src/lib/genome/siteGenome.ts
 */
jest.mock("@/lib/blog", () => ({
  getAllPosts: () => [
    { slug: "latest", title: "", date: "", excerpt: "", content: "", tags: ["gaming"] },
  ],
}));

import { getSiteGenome } from "@/lib/genome/siteGenome";

const day = new Date("2026-12-21T12:00:00Z");

describe("getSiteGenome", () => {
  const original = process.env.GENOME_SEED;
  afterEach(() => {
    process.env.GENOME_SEED = original;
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
});
