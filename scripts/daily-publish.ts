/**
 * Puts an approved daily design on main. Runs in the Daily publish
 * workflow, never by hand.
 *
 *   npx tsx scripts/daily-publish.ts [<date>]   (without a date: today's and tomorrow's, if approved)
 *
 * Claude approves a design on its own branch, design/<date>; this moves
 * it to main only if everything that can be measured holds as well:
 *
 *   - the branch changes nothing but that day's own plain files
 *   - handoff.json says it is approved, and Chad saw it if the settings
 *     on main say he sees each one
 *   - the day isn't over, and isn't on main already
 *   - the Daily preview report for exactly this commit has nothing to fix
 *   - the design check passes, with main's version of the rules
 *
 * It copies the design's files and never runs them: this job may write to
 * main, so the design's code is built and tested in Daily preview only.
 */
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { addDays, isDayId, parseHandoff, siteDay, type Handoff } from "../src/lib/daily/design";
import { outsideFiles } from "../src/lib/daily/guard";
import { designProblems, publishesAlone, runDaily, type Context } from "./daily";

const PREVIEWS = "refs/remotes/origin/design-previews";
const PLAIN_FILE = "100644";

export interface PublishResult {
  id: string;
  published: boolean;
  /** Why not, or what was published. */
  said: string;
}

const git = (ctx: Context, ...args: string[]) =>
  execFileSync("git", args, { cwd: ctx.root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const lines = (text: string) => text.split("\n").filter(Boolean);

function show(ctx: Context, ref: string, file: string): string | null {
  try {
    return git(ctx, "show", `${ref}:${file}`);
  } catch {
    return null;
  }
}

function handoffProblems(ctx: Context, id: string, handoff: Handoff): string[] {
  if (!handoff.approved || handoff.turn !== "closed") return [`it isn't approved (turn: ${handoff.turn})`];
  const seen = handoff.log.some((note) => note.turn === "chad");
  return [
    ...(handoff.id === id ? [] : [`its handoff.json is for ${handoff.id}`]),
    ...(seen || publishesAlone(ctx) ? [] : ["the settings say Chad sees each design first, and he hasn't seen this one"]),
  ];
}

/** The preview workflow's verdict on exactly this commit. */
function reportProblems(ctx: Context, id: string, commit: string): string[] {
  const json = show(ctx, PREVIEWS, `${id}/report.json`);
  const report = json ? (JSON.parse(json) as { commit?: unknown; problems?: unknown }) : {};
  if (report.commit !== commit) return ["there is no preview report for its newest commit yet"];
  if (!Array.isArray(report.problems)) return ["its preview report can't be read"];
  return report.problems.map((problem) => `preview: ${String(problem)}`);
}

function branchProblems(ctx: Context, id: string, ref: string): string[] {
  const outside = outsideFiles(lines(git(ctx, "diff", "--name-only", "--no-renames", `HEAD...${ref}`)), id);
  const odd = lines(git(ctx, "ls-tree", "-r", ref, "--", `src/daily/${id}`)).filter((line) => !line.startsWith(PLAIN_FILE));
  return [
    ...outside.map((file) => `it changes ${file}`),
    ...(odd.length > 0 ? [`it holds something that isn't a plain file`] : []),
  ];
}

/** Publishes one design, or says why it stays where it is. Leaves the commit unpushed. */
export function publishDesign(ctx: Context, id: string): PublishResult {
  const no = (said: string): PublishResult => ({ id, published: false, said });
  const ref = `refs/remotes/origin/design/${id}`;
  if (!isDayId(id)) return no("only a day can be published");
  if (id < siteDay(ctx.now)) return no("its day is over");
  if (fs.existsSync(path.join(ctx.root, "src", "daily", id))) return no("it is on main already");
  const text = show(ctx, ref, `src/daily/${id}/handoff.json`);
  if (text === null) return no("it has no branch with a handoff");
  const handoff = parseHandoff(text);
  if (!handoff.ok) return no(handoff.problems.join("; "));

  const commit = git(ctx, "rev-parse", ref);
  const before = [...handoffProblems(ctx, id, handoff.value), ...branchProblems(ctx, id, ref)];
  const problems = before.length > 0 ? before : reportProblems(ctx, id, commit);
  if (problems.length > 0) return no(problems.join("; "));

  git(ctx, "checkout", ref, "--", `src/daily/${id}`);
  const found = designProblems(ctx, id);
  if (found.length > 0) {
    git(ctx, "reset", "-q", "--hard");
    return no(found.join("; "));
  }
  runDaily(["retire"], ctx);
  git(ctx, "add", "-A", "--", "src/daily");
  git(ctx, "commit", "-q", "-m", `design(${id}): publish, from ${commit.slice(0, 7)}`);
  return { id, published: true, said: `published from ${commit.slice(0, 7)}` };
}

/* istanbul ignore next -- the command line wrapper */
if (require.main === module) {
  const ctx: Context = { root: process.cwd(), now: new Date(), print: console.log };
  const today = siteDay(ctx.now);
  const ids = process.argv[2] ? [process.argv[2]] : [today, addDays(today, 1)];
  const results = ids.map((id) => publishDesign(ctx, id));
  for (const { id, said } of results) console.log(`${id}: ${said}`);
  const published = results.filter((r) => r.published).map((r) => r.id);
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `published=${published.join(" ")}\ntoday=${published.includes(today)}\n`);
  }
}
