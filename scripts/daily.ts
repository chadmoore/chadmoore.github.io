/**
 * Daily design handoff: the commands both sides use.
 *
 *   npm run daily -- recent                      what the last two weeks looked like, in words
 *   npm run daily -- new <id> [--from <old id>]  start a design folder (or carry an unused one over)
 *   npm run daily -- check <id>                  everything that can be checked without pictures
 *   npm run daily -- hand <id> --from <turn> --to <turn> --did "…" --ask "…"
 *   npm run daily -- approve <id> --did "…"      last step before publishing; refuses trials
 *   git diff --name-only origin/main...HEAD | npm run daily -- scope <id>
 *                                                fails if a branch changes more than its design
 *   npm run daily -- retire                      drop the code of designs whose day is over
 *   npm run daily -- preview <id>                a quick page to open from disk, without a full build
 *   npm run daily -- page <id>                   the built page as one file, for showing Chad
 *
 * They only read and write files. Git is left to whoever runs them, and
 * on the PC to scripts/daily-sync.mjs. See docs/daily-design.md.
 */
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import {
  addDays,
  isDayId,
  isDesignId,
  isTrialId,
  parseDesign,
  parseHandoff,
  siteDay,
  TURNS,
  type DailyDesign,
  type Handoff,
  type Turn,
} from "../src/lib/daily/design";
import { checkFolder, outsideFiles } from "../src/lib/daily/guard";
import { RECENT_DAYS } from "../src/lib/daily/limits";
import { uniquenessProblems } from "../src/lib/daily/unique";

const CODE_FILE = /\.(tsx|css)$/;
/** "show-first": Chad sees each page before it may run. "auto": a design that passes runs by itself. */
const SETTINGS_FILE = path.join("src", "daily", "settings.json");

export interface Context {
  /** Repository root. */
  root: string;
  now: Date;
  print: (line: string) => void;
  /** Reads what was piped in. */
  input?: () => string;
}

const dailyDir = (ctx: Context) => path.join(ctx.root, "src", "daily");
const folderOf = (ctx: Context, id: string) => path.join(dailyDir(ctx), id);

function readFolder(ctx: Context, id: string): Record<string, string> {
  const dir = folderOf(ctx, id);
  if (!isDesignId(id)) throw new Error(`"${id}" is not a date (YYYY-MM-DD) or a trial id (trial-1)`);
  if (!fs.existsSync(dir)) throw new Error(`there is no design folder for ${id}`);
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const odd = entries.find((e) => !e.isFile());
  if (odd) throw new Error(`${odd.name} in ${id} is not a plain file`);
  return Object.fromEntries(entries.map((e) => [e.name, fs.readFileSync(path.join(dir, e.name), "utf8")]));
}

function readHandoff(ctx: Context, id: string): Handoff {
  const parsed = parseHandoff(readFolder(ctx, id)["handoff.json"] ?? "");
  if (!parsed.ok) throw new Error(parsed.problems.join("; "));
  return parsed.value;
}

const writeJson = (file: string, data: unknown) => fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);

/** Designs of the days before `id` (a trial compares with the days before today), newest first. */
export function recentDesigns(ctx: Context, id: string): DailyDesign[] {
  const before = isDayId(id) ? id : siteDay(ctx.now);
  const after = addDays(before, -RECENT_DAYS - 1);
  return fs
    .readdirSync(dailyDir(ctx))
    .filter((day) => isDayId(day) && day < before && day > after)
    .sort((a, b) => b.localeCompare(a))
    .flatMap((day) => {
      const handoff = parseHandoff(readFolder(ctx, day)["handoff.json"] ?? "");
      const design = parseDesign(readFolder(ctx, day)["design.json"] ?? "");
      return design.ok && handoff.ok && handoff.value.approved ? [design.value] : [];
    });
}

/** The written list both sides read before designing. */
export function recentList(ctx: Context, id: string): string {
  const lines = recentDesigns(ctx, id).map(
    (d) =>
      `- ${d.id} "${d.name}": ${d.idea} Layout: ${d.layout}. Artwork: ${d.artwork}. Motion: ${d.motion} ` +
      `Motifs: ${d.motifs.join(", ")}. Font: ${d.displayFont}. Accent hue: ${d.accentHue}.`,
  );
  return lines.length > 0 ? lines.join("\n") : "- No daily designs in the last two weeks yet.";
}

function carryOver(ctx: Context, from: string, id: string): void {
  const old = readFolder(ctx, from);
  if (readHandoff(ctx, from).approved) throw new Error(`${from} was approved for its day; only an unused design can move`);
  for (const [name, text] of Object.entries(old)) {
    if (name === "handoff.json") continue;
    fs.writeFileSync(path.join(folderOf(ctx, id), name), text.replaceAll(from, id));
  }
}

const NEW_DESIGN: Omit<DailyDesign, "id"> = {
  name: "",
  idea: "",
  layout: "",
  artwork: "",
  motion: "",
  motifs: [],
  displayFont: "geist",
  hue: 0,
  accentHue: 0,
  chroma: 0.15,
  radiusRem: 0.5,
};

function startFolder(ctx: Context, id: string, from?: string): void {
  const dir = folderOf(ctx, id);
  if (!isDesignId(id)) throw new Error(`"${id}" is not a date (YYYY-MM-DD) or a trial id (trial-1)`);
  if (fs.existsSync(dir)) {
    ctx.print(`${id} already exists and its turn is ${readHandoff(ctx, id).turn}. Nothing changed.`);
    return;
  }
  if (isDayId(id) && id < siteDay(ctx.now)) throw new Error(`${id} is already over`);
  fs.mkdirSync(dir, { recursive: true });
  if (from) carryOver(ctx, from, id);
  else {
    writeJson(path.join(dir, "design.json"), { id, ...NEW_DESIGN });
    fs.writeFileSync(path.join(dir, "style.css"), "");
  }
  const handoff: Handoff = { id, turn: "claude-first", approved: false, log: [] };
  writeJson(path.join(dir, "handoff.json"), handoff);
  ctx.print(`Started src/daily/${id}${from ? ` from the unused ${from}` : ""}.`);
}

/** Problems with a design that don't need pictures to find. */
export function designProblems(ctx: Context, id: string): string[] {
  const files = readFolder(ctx, id);
  const design = parseDesign(files["design.json"] ?? "");
  return [...checkFolder(files, id), ...(design.ok ? uniquenessProblems(design.value, recentDesigns(ctx, id)) : [])];
}

function check(ctx: Context, id: string): void {
  const problems = designProblems(ctx, id);
  if (problems.length > 0) throw new Error(`${id} has ${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
  ctx.print(`${id} passes: files, code, styles and wording.`);
}

/** The only moves a turn can make. Anyone may close an unfinished design. */
const NEXT: Record<Turn, readonly Turn[]> = {
  "claude-first": ["astra", "closed"],
  astra: ["claude-finish", "closed"],
  "claude-finish": ["chad", "astra", "closed"],
  chad: ["claude-finish", "closed"],
  closed: [],
};

interface Move {
  from: Turn;
  to: Turn;
  did: string;
  ask: string;
}

function move(ctx: Context, id: string, { from, to, did, ask }: Move, approved = false): void {
  const handoff = readHandoff(ctx, id);
  if (handoff.turn === to) {
    ctx.print(`${id} is already at ${to}. Nothing changed.`);
    return;
  }
  if (handoff.turn !== from) throw new Error(`it is ${handoff.turn}'s turn on ${id}, not ${from}'s`);
  if (!NEXT[from].includes(to)) throw new Error(`${from} can't hand to ${to}`);
  if (!did.trim()) throw new Error("say what you did with --did");
  const note = { turn: from, at: ctx.now.toISOString(), did, ask };
  writeJson(path.join(folderOf(ctx, id), "handoff.json"), { ...handoff, turn: to, approved, log: [...handoff.log, note] });
  ctx.print(`${id}: ${from} handed to ${to}.`);
}

/** Whether a design may run without Chad seeing it. Anything unclear means he sees it. */
export function publishesAlone(ctx: Context): boolean {
  const file = path.join(ctx.root, SETTINGS_FILE);
  if (!fs.existsSync(file)) return false;
  const settings = JSON.parse(fs.readFileSync(file, "utf8")) as { publish?: unknown };
  return settings.publish === "auto";
}

function approve(ctx: Context, id: string, did: string): void {
  if (isTrialId(id)) throw new Error("a trial can't be published");
  if (id < siteDay(ctx.now)) throw new Error(`${id} is over; carry the design to a new day with: new <day> --from ${id}`);
  const { turn } = readHandoff(ctx, id);
  if (turn !== "claude-finish" && turn !== "chad") throw new Error(`it is ${turn}'s turn on ${id}; it can't be approved yet`);
  if (turn === "claude-finish" && !publishesAlone(ctx)) {
    throw new Error(`${SETTINGS_FILE} says to show Chad first: hand ${id} to chad, and approve it on his yes`);
  }
  check(ctx, id);
  move(ctx, id, { from: turn, to: "closed", did, ask: "" }, true);
}

/**
 * Deletes the code of designs whose day is over. Their words stay
 * (design.json, handoff.json), so later days can be told apart from
 * them, and the page itself is in the design archive.
 */
function retire(ctx: Context): void {
  const today = siteDay(ctx.now);
  const over = fs.readdirSync(dailyDir(ctx)).filter((id) => isDayId(id) && id < today);
  for (const id of over) {
    const code = fs.readdirSync(folderOf(ctx, id)).filter((name) => CODE_FILE.test(name));
    for (const name of code) fs.rmSync(path.join(folderOf(ctx, id), name));
    if (code.length > 0) ctx.print(`Retired ${id}.`);
  }
}

/** Fails if a branch changes anything but its own design. Takes the changed paths, one a line. */
function scope(ctx: Context, id: string, changed: string): void {
  const outside = outsideFiles(changed.split("\n").filter(Boolean), id);
  if (outside.length > 0) throw new Error(`changed outside src/daily/${id}:\n- ${outside.join("\n- ")}`);
  ctx.print(`Only ${id} changed.`);
}

/** Makes a built page self-contained: no scripts, fonts inside. */
export function singlePage(html: string, readFont: (name: string) => Buffer): string {
  const used = new Map<string, string>();
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<link\b[^>]*\b(?:as="(?:script|font|image)"|rel="modulepreload")[^>]*>/gi, "")
    .replace(/\/_next\/static\/media\/([\w.-]+\.woff2)/g, (_all, name: string) => {
      if (!used.has(name)) used.set(name, `data:font/woff2;base64,${readFont(name).toString("base64")}`);
      return used.get(name) as string;
    });
}

function page(ctx: Context, id: string): void {
  const html = fs.readFileSync(path.join(ctx.root, "out", "index.html"), "utf8");
  if (!html.includes(`data-daily="${id}"`)) throw new Error(`out/index.html is not ${id}; build with DAILY_PREVIEW=${id}`);
  const media = path.join(ctx.root, "out", "_next", "static", "media");
  const file = path.join(ctx.root, "daily-pictures", id, "page.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, singlePage(html, (name) => fs.readFileSync(path.join(media, path.basename(name)))));
  ctx.print(`Wrote ${path.relative(ctx.root, file)}.`);
}

function preview(ctx: Context, id: string): void {
  readFolder(ctx, id);
  // A process of its own, because it renders with the design's id in the environment.
  const script = path.join(ctx.root, "scripts", "daily-quick-preview.tsx");
  execFileSync(process.execPath, ["--import", "tsx", script, id], {
    cwd: ctx.root,
    stdio: "inherit",
    env: { ...process.env, DAILY_PREVIEW: id },
  });
}

function option(args: readonly string[], name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}

function turnOption(args: readonly string[], name: string): Turn {
  const value = option(args, name) as Turn;
  if (!TURNS.includes(value)) throw new Error(`--${name} must be one of ${TURNS.join(", ")}`);
  return value;
}

/** Runs one command. Throws with a plain message when it can't be done. */
export function runDaily(args: readonly string[], ctx: Context): void {
  const [command, id = ""] = args;
  const commands: Record<string, () => void> = {
    recent: () => ctx.print(recentList(ctx, isDesignId(id) ? id : addDays(siteDay(ctx.now), 1))),
    new: () => startFolder(ctx, id, option(args, "from")),
    check: () => check(ctx, id),
    hand: () =>
      move(ctx, id, {
        from: turnOption(args, "from"),
        to: turnOption(args, "to"),
        did: option(args, "did") ?? "",
        ask: option(args, "ask") ?? "",
      }),
    approve: () => approve(ctx, id, option(args, "did") ?? ""),
    scope: () => scope(ctx, id, ctx.input?.() ?? ""),
    retire: () => retire(ctx),
    preview: () => preview(ctx, id),
    page: () => page(ctx, id),
  };
  const run = commands[command];
  if (!run) throw new Error(`commands: ${Object.keys(commands).join(", ")}`);
  run();
}

/* istanbul ignore next -- the command line wrapper */
if (require.main === module) {
  try {
    runDaily(process.argv.slice(2), { root: process.cwd(), now: new Date(), print: console.log, input: () => fs.readFileSync(0, "utf8") });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
