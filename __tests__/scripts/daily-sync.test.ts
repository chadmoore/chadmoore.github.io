/**
 * @jest-environment node
 */
/**
 * Tests for scripts/daily-sync.mjs, the program that runs on the PC.
 *
 * It is run the way the PC runs it, as its own process, against a
 * throwaway pair of Git repositories: its whole job is Git, and what it
 * must never push is the point, so nothing here is mocked.
 */
import { execFileSync } from "child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { addDays, siteDay } from "../../src/lib/daily/design";

const SYNC = join(process.cwd(), "scripts", "daily-sync.mjs");
// Real days ahead, because the sync ignores days that have begun.
const ID = addDays(siteDay(), 1);
const LATER = addDays(siteDay(), 2);
const FOLDER = `src/daily/${ID}`;
let root: string;
let pc: string;
let claude: string;

const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();
const commit = (cwd: string, message: string) => {
  git(cwd, "add", "-A");
  git(cwd, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", message);
};
const sync = () => execFileSync(process.execPath, [SYNC, pc], { encoding: "utf8" });
const setTurn = (repo: string, turn: string, id = ID) =>
  writeFileSync(join(repo, "src/daily", id, "handoff.json"), JSON.stringify({ id, turn, approved: false, log: [] }));
const remoteHead = (branch: string) => git(claude, "ls-remote", "origin", `refs/heads/${branch}`).split("\t")[0];

function offer(id: string) {
  git(claude, "checkout", "-q", "-B", `design/${id}`, "main");
  mkdirSync(join(claude, "src/daily", id), { recursive: true });
  writeFileSync(join(claude, "src/daily", id, "Home.tsx"), "first pass");
  setTurn(claude, "astra", id);
  commit(claude, "first pass");
  git(claude, "push", "-q", "origin", `design/${id}`);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "daily-sync-"));
  const origin = join(root, "origin.git");
  claude = join(root, "claude");
  pc = join(root, "pc");
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", origin]);
  execFileSync("git", ["init", "-q", "-b", "main", claude]);
  git(claude, "remote", "add", "origin", origin);
  mkdirSync(join(claude, "src"), { recursive: true });
  writeFileSync(join(claude, "src", "site.ts"), "site");
  writeFileSync(join(claude, ".gitignore"), "/daily-pictures/\n");
  commit(claude, "site");
  git(claude, "push", "-q", "origin", "main");
  offer(ID);
  execFileSync("git", ["clone", "-q", origin, pc]);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it("brings Astra the design that waits, and leaves unfinished work alone", () => {
  expect(sync()).toContain(`ASTRA'S TURN on ${ID}`);
  writeFileSync(join(pc, FOLDER, "Home.tsx"), "half done");
  expect(sync()).toContain("in progress");
  expect(readFileSync(join(pc, FOLDER, "Home.tsx"), "utf8")).toBe("half done");
  expect(readFileSync(join(pc, "daily-pictures/STATUS.txt"), "utf8")).toContain("ASTRA'S TURN");
});

it("sends the finished turn to the design's branch once, and touches nothing else", () => {
  sync();
  const main = remoteHead("main");
  writeFileSync(join(pc, FOLDER, "Art.tsx"), "new art");
  setTurn(pc, "claude-finish");
  expect(sync()).toContain("SENT");
  git(claude, "fetch", "-q", "origin");
  expect(git(claude, "diff", "--name-only", `design/${ID}`, `origin/design/${ID}`).split("\n")).toEqual([
    `${FOLDER}/Art.tsx`,
    `${FOLDER}/handoff.json`,
  ]);
  const sent = remoteHead(`design/${ID}`);
  expect(sync()).toContain("NOTHING WAITING");
  expect(remoteHead(`design/${ID}`)).toBe(sent);
  expect(remoteHead("main")).toBe(main);
});

it("sends a design that Astra left untouched, as a finished turn", () => {
  sync();
  setTurn(pc, "claude-finish");
  expect(sync()).toContain("SENT");
  git(claude, "fetch", "-q", "origin");
  expect(git(claude, "diff", "--name-only", `design/${ID}`, `origin/design/${ID}`)).toBe(`${FOLDER}/handoff.json`);
});

it("sends nothing at all if anything outside the folder changed", () => {
  sync();
  const before = remoteHead(`design/${ID}`);
  appendFileSync(join(pc, "src/site.ts"), "changed");
  writeFileSync(join(pc, FOLDER, "install.ps1"), "x");
  setTurn(pc, "claude-finish");
  const said = sync();
  expect(said).toContain("NOT SENT");
  expect(said).toContain("src/site.ts");
  expect(said).toContain("install.ps1");
  expect(remoteHead(`design/${ID}`)).toBe(before);
});

it("doesn't send an approval, which is Claude's to give", () => {
  sync();
  const before = remoteHead(`design/${ID}`);
  const own = { id: ID, turn: "claude-finish", approved: true, log: [] };
  writeFileSync(join(pc, FOLDER, "handoff.json"), JSON.stringify(own));
  expect(sync()).toContain("Only Claude approves");
  writeFileSync(join(pc, FOLDER, "handoff.json"), JSON.stringify({ ...own, turn: "closed" }));
  sync();
  expect(remoteHead(`design/${ID}`)).toBe(before);
});

it("doesn't offer a day that has already begun", () => {
  offer(siteDay());
  expect(sync()).toContain(`ASTRA'S TURN on ${ID}`);
  setTurn(claude, "claude-finish", siteDay());
  git(claude, "push", "-q", "origin", "--delete", `design/${ID}`);
  git(pc, "checkout", "-q", "main");
  expect(sync()).toContain("NOTHING WAITING");
});

it("doesn't send a turn that Claude has closed in the meantime", () => {
  sync();
  setTurn(claude, "closed");
  commit(claude, "missed");
  git(claude, "push", "-q", "origin", `design/${ID}`);
  const before = remoteHead(`design/${ID}`);
  setTurn(pc, "claude-finish");
  sync();
  expect(remoteHead(`design/${ID}`)).toBe(before);
});

it("moves on to the next day and keeps yesterday's unfinished work in a stash", () => {
  sync();
  writeFileSync(join(pc, FOLDER, "Home.tsx"), "half done");
  setTurn(claude, "closed");
  commit(claude, "missed");
  git(claude, "push", "-q", "origin", `design/${ID}`);
  offer(LATER);
  expect(sync()).toContain(`ASTRA'S TURN on ${LATER}`);
  expect(existsSync(join(pc, "src/daily", LATER, "Home.tsx"))).toBe(true);
  expect(git(pc, "stash", "list")).toContain(`left over from ${ID}`);
});

it("says so when GitHub can't be reached, and doesn't hang", () => {
  git(pc, "remote", "set-url", "origin", join(root, "nowhere"));
  expect(sync()).toContain("SYNC FAILED");
});

it("keeps the newest pictures and drops the ones no longer offered", () => {
  git(claude, "checkout", "-q", "--orphan", "design-previews");
  git(claude, "rm", "-rqf", ".");
  mkdirSync(join(claude, ID), { recursive: true });
  writeFileSync(join(claude, ID, "sheet.jpg"), Buffer.from([0xff, 0xd8, 0x00, 0x0a]));
  writeFileSync(join(claude, ID, "odd name.exe"), "x");
  commit(claude, "pictures");
  git(claude, "push", "-q", "origin", "design-previews");
  mkdirSync(join(pc, "daily-pictures/2026-12-30"), { recursive: true });
  sync();
  expect([...readFileSync(join(pc, "daily-pictures", ID, "sheet.jpg"))]).toEqual([0xff, 0xd8, 0x00, 0x0a]);
  expect(existsSync(join(pc, "daily-pictures", ID, "odd name.exe"))).toBe(false);
  expect(existsSync(join(pc, "daily-pictures/2026-12-30"))).toBe(false);
});
