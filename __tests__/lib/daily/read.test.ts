/**
 * @jest-environment node
 */
/**
 * Tests for src/lib/daily/read.ts, against a throwaway folder.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { activeDaily, readDaily } from "@/lib/daily/read";

const DAY = "2027-01-05";
const design = {
  id: DAY, name: "N", idea: "i", layout: "l", artwork: "a", motion: "m", motifs: ["a", "b", "c"],
  displayFont: "serif", hue: 1, accentHue: 2, chroma: 0.1, radiusRem: 0,
};
let dir: string;

function write(id: string, handoff: object, files: Record<string, string> = {}) {
  mkdirSync(join(dir, id), { recursive: true });
  const all = {
    "design.json": JSON.stringify({ ...design, id }),
    "handoff.json": JSON.stringify({ id, log: [], ...handoff }),
    "style.css": "/* css */",
    "Home.tsx": "export default 1",
    ...files,
  };
  for (const [name, text] of Object.entries(all)) writeFileSync(join(dir, id, name), text);
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "daily-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  delete process.env.DAILY_PREVIEW;
  delete process.env.DAILY_OFF;
});

const approved = { turn: "closed", approved: true };

describe("activeDaily", () => {
  it("shows an approved design on its day and no other", () => {
    write(DAY, approved);
    expect(activeDaily(DAY, dir)?.design.name).toBe("N");
    expect(activeDaily("2027-01-06", dir)).toBeNull();
  });

  it.each(["claude-first", "astra", "claude-finish", "chad", "closed"])("runs the rotation while unapproved at %s", (turn) => {
    write(DAY, { turn, approved: false });
    expect(activeDaily(DAY, dir)).toBeNull();
  });

  it("runs the rotation when a file is broken or missing", () => {
    write(DAY, approved, { "design.json": "{" });
    expect(activeDaily(DAY, dir)).toBeNull();
    write(DAY, approved);
    rmSync(join(dir, DAY, "Home.tsx"));
    expect(activeDaily(DAY, dir)).toBeNull();
  });

  it("never shows a trial in a normal build, even one marked approved", () => {
    write("trial-1", approved);
    expect(activeDaily(DAY, dir)).toBeNull();
    expect(activeDaily("trial-1", dir)).toBeNull();
  });

  it("can be switched off for a build", () => {
    write(DAY, approved);
    process.env.DAILY_OFF = "1";
    expect(activeDaily(DAY, dir)).toBeNull();
  });

  it("previews any design by id, and fails loudly if it can't", () => {
    write("trial-1", { turn: "astra", approved: false });
    process.env.DAILY_PREVIEW = "trial-1";
    expect(activeDaily(DAY, dir)?.design.id).toBe("trial-1");
    process.env.DAILY_PREVIEW = "trial-2";
    expect(() => activeDaily(DAY, dir)).toThrow("trial-2");
  });
});

describe("readDaily", () => {
  it("never reads outside the folder", () => {
    expect(readDaily("../secrets", dir).ok).toBe(false);
  });

  it("refuses a folder whose files name another day", () => {
    write(DAY, { ...approved, id: "2027-01-06" });
    expect(readDaily(DAY, dir).ok).toBe(false);
  });
});
