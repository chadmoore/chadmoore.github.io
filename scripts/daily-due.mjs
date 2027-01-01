/**
 * Says which step of the daily design is due for Claude right now.
 *
 *   node scripts/daily-due.mjs
 *
 * Reads only: it fetches the design/* branches and looks at whose turn
 * it is. Needs no install and no rights to the repository, so a scheduled
 * run that can't push can use it to decide whether to ask for work. The
 * first line is always one of:
 *
 *   FIRST PASS DUE <date>                  (and "CARRY OVER <old date>" on the next line)
 *   FINISH DUE <date>
 *   NOTHING DUE: <why>
 *
 * Early in the afternoon it adds "NO NEW DESIGN FOR 3 DAYS" on the third
 * day in a row without one, so that a broken chain gets noticed once.
 *
 * The date is the next day in New York. See docs/daily-design.md.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const TIME_ZONE = "America/New_York";
/** A first pass after this hour would come too late for Astra's turn at 6 PM. */
const LAST_FIRST_PASS_HOUR = 17;
/** An unused design older than this is left alone. */
const CARRY_DAYS = 7;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** When to say, once a day, that designs have stopped coming. */
const NOTICE_HOUR = 14;
const NOTICE_DAYS = 3;
/** Turns in which a design was left lying, as opposed to closed on purpose. */
const LEFT_LYING = ["astra", "claude-finish"];

const git = (repo, args) =>
  execFileSync("git", args, { cwd: repo, encoding: "utf8", env: { ...process.env, GIT_TERMINAL_PROMPT: "0" }, stdio: ["ignore", "pipe", "pipe"] });

export function siteClock(now) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(now));
  return { day, hour };
}

export const addDays = (day, days) => new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** What is due, from the clock, each branch's turn by date, and whether the day is already on main. */
export function whatIsDue({ day, hour, turns, onMain }) {
  const next = addDays(day, 1);
  const turn = turns[next];
  if (onMain(next)) return [`NOTHING DUE: ${next} is already published.`];
  if (turn === "claude-finish") return [`FINISH DUE ${next}`];
  if (turn && turn !== "claude-first") return [`NOTHING DUE: the turn on ${next} is ${turn}.`];
  if (hour > LAST_FIRST_PASS_HOUR) return [`NOTHING DUE: too late today for a first pass of ${next}.`];
  if (turn) return [`FIRST PASS DUE ${next}`];
  const unused = Object.keys(turns)
    .filter((d) => d < next && d >= addDays(next, -CARRY_DAYS) && LEFT_LYING.includes(turns[d]) && !onMain(d))
    .sort();
  return [`FIRST PASS DUE ${next}`, ...(unused.length > 0 ? [`CARRY OVER ${unused[unused.length - 1]}`] : [])];
}

/** Says so on the third day without a design, once there has been a first one. */
export function silence({ day, hour, published }) {
  const last = published.filter((d) => d <= day).sort().pop();
  return last && hour === NOTICE_HOUR && addDays(last, NOTICE_DAYS) === day ? [`NO NEW DESIGN FOR ${NOTICE_DAYS} DAYS`] : [];
}

function readTurns(repo) {
  // Git calls a shallow fetch that matches no branch an error, so look first.
  if (!git(repo, ["ls-remote", "origin", "refs/heads/design/*"]).trim()) return {};
  // Only a shallow clone may be fetched into shallowly: it would cut a full one's history short.
  const depth = git(repo, ["rev-parse", "--is-shallow-repository"]).trim() === "true" ? ["--depth=1"] : [];
  git(repo, ["fetch", "-q", ...depth, "--prune", "origin", "+refs/heads/design/*:refs/remotes/origin/design/*"]);
  const branches = git(repo, ["for-each-ref", "--format=%(refname:lstrip=4)", "refs/remotes/origin/design/"]).split("\n");
  return Object.fromEntries(
    branches.filter((d) => DAY.test(d)).map((d) => {
      try {
        return [d, JSON.parse(git(repo, ["show", `refs/remotes/origin/design/${d}:src/daily/${d}/handoff.json`])).turn];
      } catch {
        // A branch without a readable handoff is a first pass that was cut short.
        return [d, "claude-first"];
      }
    }),
  );
}

if (process.argv[1]?.endsWith("daily-due.mjs")) {
  const repo = process.cwd();
  const clock = siteClock(process.env.DAILY_NOW ? new Date(process.env.DAILY_NOW) : new Date());
  const folder = join(repo, "src", "daily");
  const published = existsSync(folder) ? readdirSync(folder).filter((d) => DAY.test(d)) : [];
  const due = whatIsDue({ ...clock, turns: readTurns(repo), onMain: (day) => published.includes(day) });
  console.log([...due, ...silence({ ...clock, published })].join("\n"));
}
