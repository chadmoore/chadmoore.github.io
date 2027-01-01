/**
 * @jest-environment node
 */
/**
 * Tests for scripts/daily-due.mjs: the decision for each hour and state,
 * asked the way a scheduled run asks it, as a process reading Git.
 */
import { execFileSync } from "child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

const DUE = join(process.cwd(), "scripts", "daily-due.mjs");
const NEXT = "2027-01-05";
/** Jan 4 in New York. */
const AFTERNOON = "2027-01-04T19:37:00Z";
const EVENING = "2027-01-05T01:37:00Z";
let root: string;
let claude: string;
let run: string;

const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" });
const due = (now: string) => execFileSync(process.execPath, [DUE], { cwd: run, encoding: "utf8", env: { ...process.env, DAILY_NOW: now } }).trim();

function branch(day: string, turn: string) {
  git(claude, "checkout", "-q", "-B", `design/${day}`, "main");
  mkdirSync(join(claude, "src/daily", day), { recursive: true });
  writeFileSync(join(claude, "src/daily", day, "handoff.json"), JSON.stringify({ id: day, turn }));
  git(claude, "add", "-A");
  git(claude, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "--allow-empty", "-m", turn);
  git(claude, "push", "-q", "-f", "origin", `design/${day}`);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "daily-due-"));
  const origin = join(root, "origin.git");
  claude = join(root, "claude");
  run = join(root, "run");
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", origin]);
  execFileSync("git", ["init", "-q", "-b", "main", claude]);
  git(claude, "remote", "add", "origin", origin);
  git(claude, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "--allow-empty", "-m", "site");
  git(claude, "push", "-q", "origin", "main");
  execFileSync("git", ["clone", "-q", "--depth=1", `file://${origin}`, run]);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it("asks for a first pass in the afternoon, and not when Astra's hour has come", () => {
  expect(due(AFTERNOON)).toBe(`FIRST PASS DUE ${NEXT}`);
  expect(due(EVENING)).toMatch(/^NOTHING DUE: too late/);
});

it("asks again for a first pass that was cut short, and stays quiet once it's with Astra", () => {
  branch(NEXT, "claude-first");
  expect(due(AFTERNOON)).toBe(`FIRST PASS DUE ${NEXT}`);
  branch(NEXT, "astra");
  expect(due(AFTERNOON)).toMatch(/^NOTHING DUE/);
  expect(due(EVENING)).toMatch(/^NOTHING DUE: the turn on 2027-01-05 is astra/);
});

it("asks for the finish when Astra has handed back, and stops once it's closed", () => {
  branch(NEXT, "claude-finish");
  expect(due(EVENING)).toBe(`FINISH DUE ${NEXT}`);
  branch(NEXT, "closed");
  expect(due(EVENING)).toMatch(/^NOTHING DUE/);
});

it("offers a design left lying, but not one closed on purpose or long ago", () => {
  branch("2027-01-04", "astra");
  expect(due(AFTERNOON)).toBe(`FIRST PASS DUE ${NEXT}\nCARRY OVER 2027-01-04`);
  branch("2027-01-04", "closed");
  branch("2026-12-20", "astra");
  expect(due(AFTERNOON)).toBe(`FIRST PASS DUE ${NEXT}`);
});

it("leaves the history of a full clone whole", () => {
  branch(NEXT, "claude-finish");
  git(run, "fetch", "-q", "--unshallow", "origin");
  expect(due(EVENING)).toBe(`FINISH DUE ${NEXT}`);
  expect(git(run, "rev-parse", "--is-shallow-repository").trim()).toBe("false");
});

it("says once when no design has come for three days", () => {
  mkdirSync(join(run, "src/daily/2027-01-01"), { recursive: true });
  expect(due(AFTERNOON)).toBe(`FIRST PASS DUE ${NEXT}\nNO NEW DESIGN FOR 3 DAYS`);
  expect(due("2027-01-04T21:37:00Z")).not.toContain("NO NEW DESIGN");
  expect(due("2027-01-05T19:37:00Z")).not.toContain("NO NEW DESIGN");
});

it("has nothing to ask for a day that is on main, and ignores trials", () => {
  branch("trial-1", "claude-finish");
  mkdirSync(join(run, "src/daily", NEXT), { recursive: true });
  expect(due(EVENING)).toBe(`NOTHING DUE: ${NEXT} is already published.`);
});
