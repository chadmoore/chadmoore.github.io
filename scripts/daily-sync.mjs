/**
 * Daily design sync for the PC that Astra works on.
 *
 * Astra only edits files in its workspace folder; it never runs git. This
 * small program does the git part, outside Astra's sandbox, every ten
 * minutes in the evening:
 *
 *   1. fetches, and when a design is waiting for Astra, checks it out and
 *      puts its pictures in daily-pictures/
 *   2. when Astra has handed over (handoff.json says "claude-finish"),
 *      commits the day's folder and pushes it to design/<id>
 *
 * It can't do anything else: it pushes only to a design/<id> branch, only
 * the plain files of that one folder, and never with force. If Astra
 * changed anything outside the folder, it pushes nothing and says so in
 * daily-pictures/STATUS.txt.
 *
 * Set up once, from the workspace folder (docs/daily-design.md):
 *   node scripts/daily-sync.mjs --install
 * That copies this file out of the workspace, so that Astra can't edit
 * what runs, and adds a Windows scheduled task for the copy.
 *
 * Needs only Node and Git. Plain JavaScript so it runs without a build.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ID = /^(?:\d{4}-\d{2}-\d{2}|trial-\d{1,3})$/;
const FILE = /^(?:[A-Z][A-Za-z0-9]{0,39}\.tsx|style\.css|design\.json|handoff\.json)$/;
const MAX_FILE_BYTES = 48 * 1024;
const PICTURES = "daily-pictures";
const PICTURES_BRANCH = "design-previews";
const PICTURE_FILE = /^(?:[\w-]+\/)?[\w-]+\.(?:jpg|html|json|md)$/;
const LOCK_MINUTES = 15;
const TASK_NAME = "Daily design sync";

/** Nothing may stop and wait for a password window in a background run. */
const QUIET = { GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" };

const git = (repo, args, encoding = "utf8") =>
  execFileSync("git", args, {
    cwd: repo,
    encoding,
    env: { ...process.env, ...QUIET },
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
const lines = (text) => text.split("\n").filter(Boolean);

const folderOf = (id) => `src/daily/${id}`;

function handoffAt(repo, ref, id) {
  try {
    return JSON.parse(git(repo, ["show", `${ref}:${folderOf(id)}/handoff.json`]));
  } catch {
    return null;
  }
}

function localHandoff(repo, id) {
  try {
    return JSON.parse(readFileSync(join(repo, folderOf(id), "handoff.json"), "utf8"));
  } catch {
    return null;
  }
}

/** The design checked out now, from the branch name, or null. */
function currentId(repo) {
  const branch = git(repo, ["rev-parse", "--abbrev-ref", "HEAD"]).trim();
  const id = branch.startsWith("design/") ? branch.slice("design/".length) : "";
  return ID.test(id) ? id : null;
}

/** Changed and new paths in the workspace, ignoring what .gitignore covers. */
function changedPaths(repo) {
  const tracked = lines(git(repo, ["diff", "--name-only", "--no-renames", "HEAD"]));
  const added = lines(git(repo, ["ls-files", "--others", "--exclude-standard"]));
  return [...new Set([...tracked, ...added])];
}

function problemWith(repo, id, path) {
  const prefix = `${folderOf(id)}/`;
  if (!path.startsWith(prefix) || !FILE.test(path.slice(prefix.length))) return `${path} is not one of this design's files`;
  const full = join(repo, path);
  if (!existsSync(full)) return null;
  if (!lstatSync(full).isFile()) return `${path} is not a plain file`;
  return statSync(full).size > MAX_FILE_BYTES ? `${path} is larger than ${MAX_FILE_BYTES / 1024} KB` : null;
}

/** Commits and pushes Astra's finished turn. Returns what happened, in words. */
function pushTurn(repo, id) {
  const branch = `design/${id}`;
  const changed = changedPaths(repo);
  const problems = changed.map((path) => problemWith(repo, id, path)).filter(Boolean);
  if (problems.length > 0) {
    return `NOT SENT. Undo or move these, then this is tried again:\n- ${problems.join("\n- ")}`;
  }
  if (localHandoff(repo, id)?.approved !== false) return `NOT SENT. Only Claude approves: set "approved" back to false in handoff.json.`;
  const remote = handoffAt(repo, `origin/${branch}`, id);
  if (remote?.turn !== "astra") return `NOT SENT. The turn on ${id} is no longer Astra's (${remote?.turn ?? "branch is gone"}).`;
  if (changed.length > 0) {
    // The day's files by name, so nothing else can ride along.
    git(repo, ["add", "-A", "--", ...changed]);
    git(repo, [
      "-c", "user.name=Astra (daily sync)", "-c", "user.email=astra@daily-design.invalid",
      "commit", "-q", "-m", `design(${id}): Astra's turn`,
    ]);
  }
  git(repo, ["push", "-q", "origin", `HEAD:refs/heads/${branch}`]);
  return `SENT. ${id} is with Claude now. Nothing more to do today.`;
}

/** Too late for Astra: the day has begun, or is over, in New York. Trials never are. */
const isTooLate = (id) => !id.startsWith("trial") && id <= new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

/** Designs waiting for Astra on GitHub: real days first, newest first, then trials. */
function waiting(repo) {
  const refs = lines(git(repo, ["for-each-ref", "--format=%(refname:lstrip=3)", "refs/remotes/origin/design/"]));
  return refs
    .map((ref) => ref.slice("design/".length))
    .filter((id) => ID.test(id) && !isTooLate(id) && handoffAt(repo, `origin/design/${id}`, id)?.turn === "astra")
    .sort((a, b) => Number(a.startsWith("trial")) - Number(b.startsWith("trial")) || b.localeCompare(a));
}

/** Copies the preview pictures out of their branch (only plain, expected names) and drops those it no longer holds. */
function savePictures(repo) {
  let names;
  try {
    names = lines(git(repo, ["ls-tree", "-r", "--name-only", `origin/${PICTURES_BRANCH}`]));
  } catch {
    return;
  }
  const kept = new Set(names.map((name) => name.split("/")[0]));
  const old = existsSync(join(repo, PICTURES)) ? readdirSync(join(repo, PICTURES)).filter((n) => ID.test(n) && !kept.has(n)) : [];
  for (const id of old) rmSync(join(repo, PICTURES, id), { recursive: true, force: true });
  for (const name of names.filter((n) => PICTURE_FILE.test(n))) {
    const file = join(repo, PICTURES, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, git(repo, ["show", `origin/${PICTURES_BRANCH}:${name}`], "buffer"));
  }
}

/** Checks out the design that waits for Astra. Keeps any unfinished older work in a stash. */
function takeTurn(repo, id) {
  const branch = `design/${id}`;
  const fromId = currentId(repo);
  const dirty = changedPaths(repo).length > 0;
  if (fromId === id && dirty) return `ASTRA'S TURN on ${id}, in progress. Files: ${folderOf(id)}/`;
  if (dirty) git(repo, ["-c", "user.name=daily sync", "-c", "user.email=sync@daily-design.invalid", "stash", "push", "-u", "-q", "-m", `left over from ${fromId ?? "another branch"}`]);
  git(repo, ["checkout", "-q", "-B", branch, `origin/${branch}`]);
  savePictures(repo);
  return `ASTRA'S TURN on ${id}. Files: ${folderOf(id)}/  Pictures: ${PICTURES}/${id}/`;
}

/** One pass. Returns the status line it leaves for Astra and Chad. */
export function syncOnce(repo) {
  git(repo, ["fetch", "-q", "--prune", "origin", "+refs/heads/design/*:refs/remotes/origin/design/*"]);
  try {
    git(repo, ["fetch", "-q", "origin", `+refs/heads/${PICTURES_BRANCH}:refs/remotes/origin/${PICTURES_BRANCH}`]);
  } catch {
    // No pictures yet; the design itself is what matters.
  }
  const id = currentId(repo);
  const finished = id !== null && localHandoff(repo, id)?.turn === "claude-finish";
  const unsent = finished && handoffAt(repo, `origin/design/${id}`, id)?.turn === "astra";
  if (unsent) return pushTurn(repo, id);
  const [next] = waiting(repo);
  return next ? takeTurn(repo, next) : "NOTHING WAITING. There is no design for Astra right now.";
}

function withLock(repo, work) {
  const lock = join(repo, PICTURES, ".sync-lock");
  mkdirSync(dirname(lock), { recursive: true });
  const isStale = existsSync(lock) && Date.now() - statSync(lock).mtimeMs > LOCK_MINUTES * 60_000;
  if (isStale) rmSync(lock);
  try {
    writeFileSync(lock, String(process.pid), { flag: "wx" });
  } catch {
    return "ANOTHER SYNC IS RUNNING.";
  }
  try {
    return work();
  } finally {
    rmSync(lock, { force: true });
  }
}

/** Runs one pass and writes its status where Astra reads it. */
export function runSync(repo) {
  let status;
  try {
    status = withLock(repo, () => syncOnce(repo));
  } catch (error) {
    const detail = String(error.stderr || error.message || error).trim().split("\n").slice(0, 4).join("\n");
    status = `SYNC FAILED.\n${detail}`;
  }
  mkdirSync(join(repo, PICTURES), { recursive: true });
  writeFileSync(join(repo, PICTURES, "STATUS.txt"), `${status}\nChecked ${new Date().toLocaleString("en-US")}\n`);
  return status;
}

/**
 * Starts sync.cmd beside it with window style 0, hidden, so no console
 * ever opens or takes the focus from what Chad is doing. JScript and not
 * VBScript, which new Windows versions switch off from 2027.
 */
const HIDDEN_START = `new ActiveXObject("WScript.Shell").Run('"' + WScript.ScriptFullName.replace(/[^\\\\]+$/, "sync.cmd") + '"', 0, true);\r\n`;

/** Copies this file out of the workspace and adds the Windows scheduled task for the copy. */
function install(repo) {
  if (process.platform !== "win32") throw new Error("--install is for Windows. Elsewhere, run this file on a timer.");
  const home = join(process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local"), "daily-design");
  const copy = join(home, "daily-sync.mjs");
  mkdirSync(home, { recursive: true });
  copyFileSync(fileURLToPath(import.meta.url), copy);
  // schtasks limits what it runs to 262 characters, so the paths live in a small .cmd file.
  const run = join(home, "sync.cmd");
  writeFileSync(run, `@"${process.execPath}" "${copy}" "${repo}"\r\n`);
  const start = join(home, "sync-hidden.js");
  writeFileSync(start, HIDDEN_START);
  const task = `wscript.exe //B //Nologo //E:JScript "${start}"`;
  execFileSync("schtasks", ["/create", "/f", "/tn", TASK_NAME, "/tr", task, "/sc", "minute", "/mo", "10", "/st", "17:30", "/et", "20:45", "/it"], { stdio: "inherit" });
  console.log(`Installed to ${home}. It runs every 10 minutes from 5:30 to 8:45 PM while you are signed in, without opening a window.`);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  if (args[0] === "--install") install(process.cwd());
  else {
    const repo = resolve(args[0] ?? process.cwd());
    if (!existsSync(join(repo, ".git")) || !readdirSync(repo).includes("src")) throw new Error(`${repo} is not the site's folder`);
    console.log(runSync(repo));
  }
}
