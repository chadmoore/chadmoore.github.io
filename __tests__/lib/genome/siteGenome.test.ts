/**
 * Tests for src/lib/genome/siteGenome.ts
 */
jest.mock("@/lib/blog", () => ({
  getAllPosts: () => [
    { slug: "latest", title: "", date: "", excerpt: "", content: "", tags: ["gaming"] },
  ],
}));

const mockActiveDaily = jest.fn();
jest.mock("@/lib/daily/read", () => ({ activeDaily: (day: string) => mockActiveDaily(day) }));

import { siteDay } from "@/lib/daily/design";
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

describe("a day with a design of its own", () => {
  const design = {
    id: "2026-12-21", name: "Line Map", hue: 250, accentHue: 28, chroma: 0.19, radiusRem: 0.25, displayFont: "grotesk",
  };
  const original = process.env.GENOME_SEED;
  beforeEach(() => {
    delete process.env.GENOME_SEED;
  });
  afterEach(() => {
    mockActiveDaily.mockReset();
    process.env.GENOME_SEED = original;
  });

  it("takes its name, type and palette from the design", () => {
    mockActiveDaily.mockReturnValue({ design });
    expect(getSiteGenome(day)).toMatchObject({
      hue: 250, accentHue: 28, chroma: 0.19, radiusRem: 0.25, displayFont: "grotesk", scheme: "auto",
      daily: { id: "2026-12-21", name: "Line Map" },
    });
    expect(mockActiveDaily).toHaveBeenCalledWith("2026-12-21");
  });

  it("gets a genome id of its own, so the archive keeps it apart from that day's style", () => {
    const style = getSiteGenome(day);
    mockActiveDaily.mockReturnValue({ design });
    expect(getSiteGenome(day).id).not.toBe(style.id);
  });

  it("keeps the artwork that was approved, whatever day it is built on", () => {
    mockActiveDaily.mockReturnValue({ design });
    expect(getSiteGenome(new Date("2026-12-20T12:00:00Z")).seed).toBe(getSiteGenome(day).seed);
  });
});

describe("siteBuildDate and dayOf", () => {
  it("keeps today's date in the evening in New York, when UTC has moved on", () => {
    jest.useFakeTimers({ now: new Date("2027-01-03T01:30:00Z") });
    expect(dayOf(siteBuildDate())).toBe("2027-01-02");
    jest.useRealTimers();
  });

  afterEach(() => {
    delete process.env.GENOME_DATE;
  });

  it("follows GENOME_DATE when set", () => {
    process.env.GENOME_DATE = "2026-12-25";
    expect(dayOf(siteBuildDate())).toBe("2026-12-25");
  });

  it("falls back to now for an unreadable GENOME_DATE", () => {
    process.env.GENOME_DATE = "not-a-date";
    expect(dayOf(siteBuildDate())).toBe(siteDay());
  });

  it("gives the UTC day of a date", () => {
    expect(dayOf(new Date("2026-12-23T23:30:00Z"))).toBe("2026-12-23");
  });
});
