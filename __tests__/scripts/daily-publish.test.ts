/**
 * @jest-environment node
 */
/**
 * Tests for scripts/daily-publish.ts, against throwaway Git repositories:
 * what it lets onto main is the point, so Git isn't mocked.
 */
import { execFileSync } from "child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, join } from "path";
import { publishDesign } from "../../scripts/daily-publish";
import type { Context } from "../../scripts/daily";

const DAY = "2027-01-05";
let root: string;
let ctx: Context;

const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: "pipe" }).trim();
const write = (file: string, text: string | object) => {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), typeof text === "string" ? text : JSON.stringify(text));
};
const commit = (message: string) => {
  git("add", "-A");
  git("commit", "-q", "-m", message);
};
const folder = (id: string) => `src/daily/${id}`;

function writeDesign(id: string, handoff: object = {}) {
  // Two looks that share nothing, because publishing compares them too.
  const look =
    id === DAY
      ? { layout: "dial", artwork: "gears", motifs: ["cog", "hand", "spring"], displayFont: "serif", accentHue: 200 }
      : { layout: "map", artwork: "lines", motifs: ["tram", "stop", "track"], displayFont: "mono", accentHue: 20 };
  write(`${folder(id)}/design.json`, { id, name: `D ${id}`, idea: "i", motion: "still", hue: 1, chroma: 0.1, radiusRem: 0, ...look });
  write(`${folder(id)}/style.css`, `[data-daily="${id}"] h1 { color: red; }`);
  write(`${folder(id)}/Home.tsx`, "export default function Home() { return null; }");
  write(`${folder(id)}/handoff.json`, { id, turn: "closed", approved: true, log: [], ...handoff });
}

/** Commits what `change` writes as the design's branch, with a preview report for it. */
function offer(change: () => void, report: object = {}) {
  git("checkout", "-q", "-B", "work", "main");
  change();
  commit("design");
  const sha = git("rev-parse", "HEAD");
  git("update-ref", `refs/remotes/origin/design/${DAY}`, sha);
  git("checkout", "-q", "--orphan", "pictures");
  git("rm", "-rqf", ".");
  write(`${DAY}/report.json`, { commit: sha, problems: [], ...report });
  commit("pictures");
  git("update-ref", "refs/remotes/origin/design-previews", "HEAD");
  git("checkout", "-q", "main");
  git("branch", "-q", "-D", "work", "pictures");
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "daily-publish-"));
  git("init", "-q", "-b", "main");
  git("config", "user.name", "t");
  git("config", "user.email", "t@example.invalid");
  write("src/site.ts", "site");
  write("src/daily/settings.json", { publish: "auto" });
  writeDesign("2027-01-02");
  commit("site");
  ctx = { root, now: new Date("2027-01-05T01:30:00Z"), print: () => undefined };
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it("puts an approved design on main and retires the code of days that are over", () => {
  offer(() => writeDesign(DAY));
  expect(publishDesign(ctx, DAY)).toEqual({ id: DAY, published: true, said: expect.stringContaining("published from") });
  const changed = git("show", "--name-status", "--no-renames", "--format=", "HEAD").split("\n").map((l) => l.split("\t").join(" ")).sort();
  expect(changed).toEqual([
    `A ${folder(DAY)}/Home.tsx`,
    `A ${folder(DAY)}/design.json`,
    `A ${folder(DAY)}/handoff.json`,
    `A ${folder(DAY)}/style.css`,
    "D src/daily/2027-01-02/Home.tsx",
    "D src/daily/2027-01-02/style.css",
  ]);
  expect(publishDesign(ctx, DAY).said).toContain("already");
});

it.each<[string, () => void, object, string]>([
  ["isn't approved", () => writeDesign(DAY, { approved: false }), {}, "isn't approved"],
  ["says approved out of turn", () => writeDesign(DAY, { turn: "claude-finish" }), {}, "isn't approved"],
  ["changes another file", () => { writeDesign(DAY); write("src/site.ts", "changed"); }, {}, "changes src/site.ts"],
  ["changes a workflow", () => { writeDesign(DAY); write(".github/workflows/x.yml", "x"); }, {}, "x.yml"],
  ["holds a link to elsewhere", () => { writeDesign(DAY); symlinkSync("/etc/passwd", join(root, folder(DAY), "Art.tsx")); }, {}, "plain file"],
  ["breaks the rules for code", () => { writeDesign(DAY); write(`${folder(DAY)}/Home.tsx`, `import fs from "fs";`); }, {}, 'imports "fs"'],
  ["was photographed at another commit", () => writeDesign(DAY), { commit: "old" }, "no preview report"],
  ["has something left to fix", () => writeDesign(DAY), { problems: ["It looks like Jan 4"] }, "It looks like Jan 4"],
])("leaves main alone when the design %s", (_what, change, report, why) => {
  offer(change, report);
  const before = git("rev-parse", "HEAD");
  expect(publishDesign(ctx, DAY)).toMatchObject({ published: false, said: expect.stringContaining(why) });
  expect(git("rev-parse", "HEAD")).toBe(before);
  expect(git("status", "--porcelain")).toBe("");
  expect(existsSync(join(root, folder(DAY)))).toBe(false);
});

it("waits for Chad when the settings on main say he sees each one", () => {
  write("src/daily/settings.json", { publish: "show-first" });
  commit("show first");
  // The branch can't change that for itself.
  offer(() => writeDesign(DAY));
  expect(publishDesign(ctx, DAY).said).toContain("Chad sees each design first");
  offer(() => writeDesign(DAY, { log: [{ turn: "chad", at: "x", did: "yes", ask: "" }] }));
  expect(publishDesign(ctx, DAY).published).toBe(true);
});

it("never publishes a trial, a missing design or a day that is over", () => {
  expect(publishDesign(ctx, "trial-1").published).toBe(false);
  expect(publishDesign(ctx, "2027-01-06").said).toContain("no branch");
  expect(publishDesign(ctx, "2027-01-01").said).toContain("over");
});
