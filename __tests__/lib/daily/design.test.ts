/**
 * Tests for src/lib/daily/design.ts
 */
import { addDays, isDesignId, isLive, parseDesign, parseHandoff, siteDay, type Handoff } from "@/lib/daily/design";

const validDesign = {
  id: "2027-01-05",
  name: "Line Map",
  idea: "A transit map of skills",
  layout: "map into strips",
  artwork: "transit network",
  motion: "Trains run",
  motifs: ["map", "stations", "trains"],
  displayFont: "grotesk",
  hue: 250,
  accentHue: 28,
  chroma: 0.19,
  radiusRem: 0.25,
};

describe("siteDay", () => {
  it("is still today in the evening in New York, when UTC is already tomorrow", () => {
    expect(siteDay(new Date("2027-01-02T01:30:00Z"))).toBe("2027-01-01");
  });

  it("is the new day at the nightly build, in winter and in summer", () => {
    expect(siteDay(new Date("2027-01-02T06:17:00Z"))).toBe("2027-01-02");
    expect(siteDay(new Date("2027-07-02T06:17:00Z"))).toBe("2027-07-02");
  });
});

describe("addDays", () => {
  it("crosses months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });
});

describe("isDesignId", () => {
  it("takes days and trials, and nothing that could be a path", () => {
    expect(["2027-01-05", "trial-1"].every(isDesignId)).toBe(true);
    expect(["contract", "../x", "2027-13-45", "trial-", "2027-01-05/x"].some(isDesignId)).toBe(false);
  });
});

describe("parseDesign", () => {
  it("reads a complete design", () => {
    expect(parseDesign(JSON.stringify(validDesign))).toEqual({ ok: true, value: validDesign });
  });

  it("names every field that is wrong", () => {
    const parsed = parseDesign(JSON.stringify({ ...validDesign, name: "", hue: 400, motifs: ["one"], displayFont: "comic" }));
    expect(parsed.ok).toBe(false);
    const text = parsed.ok ? "" : parsed.problems.join(" ");
    for (const word of ["name", "hue", "motifs", "displayFont"]) expect(text).toContain(word);
  });

  it("refuses text that isn't a JSON object", () => {
    expect(parseDesign("nope").ok).toBe(false);
    expect(parseDesign("[]").ok).toBe(false);
  });
});

describe("handoff", () => {
  const closed: Handoff = { id: "2027-01-05", turn: "closed", approved: true, log: [] };

  it("reads a handoff and refuses an unknown turn", () => {
    expect(parseHandoff(JSON.stringify(closed))).toEqual({ ok: true, value: closed });
    expect(parseHandoff(JSON.stringify({ ...closed, turn: "someone" })).ok).toBe(false);
    expect(parseHandoff(JSON.stringify({ ...closed, log: [{ turn: "astra" }] })).ok).toBe(false);
  });

  it("is live only when approved, closed and on its own day", () => {
    expect(isLive(closed, "2027-01-05")).toBe(true);
    expect(isLive(closed, "2027-01-06")).toBe(false);
    expect(isLive({ ...closed, approved: false }, "2027-01-05")).toBe(false);
    expect(isLive({ ...closed, turn: "chad" }, "2027-01-05")).toBe(false);
  });

  it("never makes a trial live", () => {
    expect(isLive({ ...closed, id: "trial-1" }, "trial-1")).toBe(false);
  });
});
