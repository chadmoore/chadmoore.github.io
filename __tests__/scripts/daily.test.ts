/**
 * @jest-environment node
 */
/**
 * Tests for scripts/daily.ts, against a throwaway folder (like
 * archive-design.test.ts, because the script's job is moving files).
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { runDaily, singlePage, type Context } from "../../scripts/daily";

const DAY = "2027-01-05";
let root: string;
let printed: string[];
let ctx: Context;

const folder = (id: string) => join(root, "src", "daily", id);
const handoff = (id: string) => JSON.parse(readFileSync(join(folder(id), "handoff.json"), "utf8"));
const run = (...args: string[]) => runDaily(args, ctx);

const publish = (mode: string) => writeFileSync(join(root, "src", "daily", "settings.json"), JSON.stringify({ publish: mode }));

/** Fills a started folder with a small design that passes the checks. */
function fill(id: string, design: object = {}) {
  const base = {
    id, name: `Design ${id}`, idea: "i", layout: `layout${id}`, artwork: `art${id}`, motion: "still",
    motifs: [`m${id}`, `n${id}`, `o${id}`], displayFont: "serif", hue: 10, accentHue: 200, chroma: 0.1, radiusRem: 0,
  };
  writeFileSync(join(folder(id), "design.json"), JSON.stringify({ ...base, ...design }));
  writeFileSync(join(folder(id), "style.css"), `[data-daily="${id}"] h1 { color: red; }`);
  writeFileSync(join(folder(id), "Home.tsx"), "export default function Home() { return null; }");
}

function finish(id: string, design: object = {}) {
  run("new", id);
  fill(id, design);
  run("hand", id, "--from", "claude-first", "--to", "astra", "--did", "first pass", "--ask", "refine");
  run("hand", id, "--from", "astra", "--to", "claude-finish", "--did", "refined", "--ask", "finish");
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "daily-cli-"));
  mkdirSync(join(root, "src", "daily"), { recursive: true });
  publish("auto");
  printed = [];
  ctx = { root, now: new Date("2027-01-04T20:00:00Z"), print: (line) => printed.push(line) };
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("the handoff", () => {
  it("goes from first pass to Astra to finish to approved, and keeps a log", () => {
    finish(DAY);
    run("approve", DAY, "--did", "checked");
    expect(handoff(DAY)).toMatchObject({ turn: "closed", approved: true });
    expect(handoff(DAY).log.map((n: { turn: string }) => n.turn)).toEqual(["claude-first", "astra", "claude-finish"]);
  });

  it("does nothing the second time a step runs", () => {
    run("new", DAY);
    fill(DAY);
    const hand = ["hand", DAY, "--from", "claude-first", "--to", "astra", "--did", "x", "--ask", "y"];
    run(...hand);
    run(...hand);
    run("new", DAY);
    expect(handoff(DAY).log).toHaveLength(1);
    expect(existsSync(join(folder(DAY), "Home.tsx"))).toBe(true);
  });

  it("refuses a step out of turn", () => {
    run("new", DAY);
    fill(DAY);
    expect(() => run("hand", DAY, "--from", "astra", "--to", "claude-finish", "--did", "x")).toThrow("claude-first's turn");
    expect(() => run("approve", DAY, "--did", "x")).toThrow("claude-first's turn");
  });

  it("can't skip a turn or leave without a word", () => {
    run("new", DAY);
    expect(() => run("hand", DAY, "--from", "claude-first", "--to", "chad", "--did", "x")).toThrow("can't hand");
    expect(() => run("hand", DAY, "--from", "claude-first", "--to", "astra")).toThrow("--did");
  });
});

describe("a design Astra left untouched", () => {
  it("is handed back, checked and approved like any other", () => {
    run("new", DAY);
    fill(DAY);
    run("hand", DAY, "--from", "claude-first", "--to", "astra", "--did", "first pass", "--ask", "");
    const before = readFileSync(join(folder(DAY), "Home.tsx"), "utf8");
    run("hand", DAY, "--from", "astra", "--to", "claude-finish", "--did", "left as it is: excellent already", "--ask", "");
    expect(readFileSync(join(folder(DAY), "Home.tsx"), "utf8")).toBe(before);
    run("approve", DAY, "--did", "checked");
    expect(handoff(DAY).approved).toBe(true);
  });
});

describe("approve", () => {
  it("waits for Chad while the setting says to show him first", () => {
    publish("show-first");
    finish(DAY);
    expect(() => run("approve", DAY, "--did", "x")).toThrow("show Chad first");
    run("hand", DAY, "--from", "claude-finish", "--to", "chad", "--did", "x", "--ask", "look");
    run("approve", DAY, "--did", "he said yes");
    expect(handoff(DAY).approved).toBe(true);
  });

  it("never approves a trial, or a day that is over, even when designs publish on their own", () => {
    publish("auto");
    finish("trial-1");
    expect(() => run("approve", "trial-1", "--did", "x")).toThrow("trial");
    finish(DAY);
    ctx = { ...ctx, now: new Date("2027-01-06T20:00:00Z") };
    expect(() => run("approve", DAY, "--did", "x")).toThrow("over");
  });

  it("checks the design again", () => {
    finish(DAY);
    writeFileSync(join(folder(DAY), "Home.tsx"), `import fs from "fs";`);
    expect(() => run("approve", DAY, "--did", "x")).toThrow('imports "fs"');
    expect(handoff(DAY).approved).toBe(false);
  });
});

describe("check", () => {
  it("compares with approved days of the last two weeks only", () => {
    finish("2027-01-04", { layout: "gear dial" });
    run("new", DAY);
    fill(DAY, { layout: "gear dial", displayFont: "mono", accentHue: 20 });
    expect(() => run("check", DAY)).not.toThrow();
    run("approve", "2027-01-04", "--did", "x");
    expect(() => run("check", DAY)).toThrow("too close to 2027-01-04");
  });
});

describe("new --from", () => {
  it("carries an unused design over to another day, renamed throughout", () => {
    finish("2027-01-04");
    run("hand", "2027-01-04", "--from", "claude-finish", "--to", "closed", "--did", "missed");
    run("new", DAY, "--from", "2027-01-04");
    expect(readFileSync(join(folder(DAY), "style.css"), "utf8")).toContain(`[data-daily="${DAY}"]`);
    expect(JSON.parse(readFileSync(join(folder(DAY), "design.json"), "utf8")).id).toBe(DAY);
    expect(handoff(DAY)).toMatchObject({ turn: "claude-first", approved: false, log: [] });
  });

  it("won't reuse a design that already ran", () => {
    finish("2027-01-04");
    run("approve", "2027-01-04", "--did", "x");
    expect(() => run("new", DAY, "--from", "2027-01-04")).toThrow("approved");
  });
});

describe("scope", () => {
  const scope = (changed: string) => runDaily(["scope", DAY], { ...ctx, input: () => changed });

  it("passes a branch that changes only its design, and names anything else", () => {
    expect(() => scope(`src/daily/${DAY}/Home.tsx\n`)).not.toThrow();
    expect(() => scope(`src/daily/${DAY}/Home.tsx\npackage.json\n`)).toThrow("package.json");
  });
});

describe("retire", () => {
  it("drops the code of days that are over and keeps their words", () => {
    finish("2027-01-04");
    finish(DAY);
    ctx = { ...ctx, now: new Date("2027-01-05T20:00:00Z") };
    run("retire");
    expect(readdirSync(folder("2027-01-04")).sort()).toEqual(["design.json", "handoff.json"]);
    expect(readdirSync(folder(DAY))).toHaveLength(4);
  });
});

describe("singlePage", () => {
  it("drops scripts and carries its fonts inside", () => {
    const html = `<head><link rel="preload" as="script" href="/a.js"><style>@font-face{src:url(/_next/static/media/a.woff2)}</style></head><script>x</script>`;
    const page = singlePage(html, () => Buffer.from("font"));
    expect(page).not.toMatch(/<script|<link/);
    expect(page).toContain("data:font/woff2;base64,Zm9udA==");
  });
});
