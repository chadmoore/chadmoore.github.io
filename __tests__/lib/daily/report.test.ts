/**
 * Tests for src/lib/daily/report.ts
 */
import { closest, judge, reportMarkdown, SAME_ART, type Measured } from "@/lib/daily/report";

const fine: Measured = {
  id: "2027-01-05",
  commit: "abc",
  pageBytes: 100_000,
  pageLimit: 300_000,
  motion: 0.02,
  motionWhenReduced: 0,
  phoneOverflow: 0,
  lowContrast: [],
  outsideRequests: [],
  errors: [],
  hasArt: true,
  pages: [{ label: "Jan 4", alike: 0.2 }],
  arts: [{ label: "Jan 4", alike: 0.1 }],
};

describe("judge", () => {
  it("passes a design that is its own and behaves", () => {
    const report = judge(fine);
    expect(report.problems).toEqual([]);
    expect(report.notes).toEqual([]);
    expect(reportMarkdown(report)).toContain("no problems found");
  });

  it("fails an artwork that looks like a recent one", () => {
    const report = judge({ ...fine, arts: [{ label: "Jan 4 Aurora", alike: SAME_ART }] });
    expect(report.problems).toHaveLength(1);
    expect(report.problems[0]).toContain("Jan 4 Aurora");
  });

  it("fails each broken thing on its own", () => {
    const broken: Partial<Measured>[] = [
      { hasArt: false },
      { motionWhenReduced: 0.1 },
      { phoneOverflow: 12 },
      { outsideRequests: ["https://example.com/x"] },
      { errors: ["boom"] },
      { lowContrast: ["light: Email (2.1)"] },
      { pageBytes: 400_000 },
    ];
    for (const change of broken) expect(judge({ ...fine, ...change }).problems).toHaveLength(1);
  });

  it("only notes stillness and busyness, which are for judgement", () => {
    expect(judge({ ...fine, motion: 0 })).toMatchObject({ problems: [], notes: [expect.stringContaining("barely moves")] });
    expect(judge({ ...fine, motion: 0.5 })).toMatchObject({ problems: [], notes: [expect.stringContaining("subtle")] });
  });
});

describe("closest", () => {
  it("puts the most alike first", () => {
    expect(closest(["a", "b"], [0.1, 0.9]).map((l) => l.label)).toEqual(["b", "a"]);
  });
});
