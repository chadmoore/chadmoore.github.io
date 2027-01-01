/**
 * Pictures and measurements of a daily design, for the two who make it.
 *
 *   npx tsx scripts/daily-pictures.ts --id <id> --commit <sha> [--out out] [--archive .design-archive] [--to pictures]
 *
 * Runs in the Daily preview workflow (.github/workflows/daily-preview.yml)
 * on a build made with DAILY_PREVIEW=<id>, using the runner's own Chrome
 * over its debugging protocol, so the site gains no dependency. Needs
 * Node 22 for its built-in WebSocket. Writes to <to>/<id>/:
 *
 *   desktop-light, desktop-dark, phone-light, phone-dark   the whole page
 *   sheet.jpg       the first screen beside every look of the last two weeks
 *   sheet-art.jpg   the same for the artwork alone
 *   report.md/json  how close it is to each of them, motion, overflow,
 *                   contrast, outside requests and page weight
 */
import { spawn, type ChildProcess } from "child_process";
import fs from "fs";
import http from "http";
import os from "os";
import path from "path";
import { addDays, isDayId, isDesignId, siteDay } from "../src/lib/daily/design";
import { MAX_PAGE_BYTES, RECENT_DAYS } from "../src/lib/daily/limits";
import { parseManifest } from "../src/lib/genome/archive";
import { closest, judge, reportMarkdown, type Measured, type Report } from "../src/lib/daily/report";

const DESKTOP = { width: 1280, height: 800, mobile: false };
const PHONE = { width: 390, height: 844, mobile: true };
const MOTION_GAP_MS = 2500;
const TYPES: Record<string, string> = {
  ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
  ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon",
};

interface Screen {
  width: number;
  height: number;
  mobile: boolean;
}

type Json = Record<string, unknown>;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Serves out/, with the archive branch's frozen pages under /archive. */
function serve(out: string, archive: string): Promise<{ url: string; close: () => void }> {
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
    const [root, rest] = name.startsWith("/archive/") ? [archive, name.slice("/archive".length)] : [out, name];
    const base = path.join(root, path.normalize(rest));
    const file = [base, `${base}.html`, path.join(base, "index.html")].find(
      (f) => f.startsWith(path.resolve(root)) && fs.existsSync(f) && fs.statSync(f).isFile(),
    );
    res.writeHead(file ? 200 : 404, { "content-type": TYPES[path.extname(file ?? "")] ?? "application/octet-stream" });
    res.end(file ? fs.readFileSync(file) : "");
  });
  return new Promise((done) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      done({ url: `http://127.0.0.1:${port}`, close: () => server.close() });
    });
  });
}

/** One Chrome, one tab, driven over the DevTools protocol. */
class Browser {
  private next = 1;
  private readonly waiting = new Map<number, { done: (r: Json) => void; fail: (e: Error) => void }>();
  readonly events: { method: string; params: Json }[] = [];

  private constructor(private readonly chrome: ChildProcess, private readonly socket: WebSocket, private session = "") {
    socket.addEventListener("message", ({ data }) => this.receive(JSON.parse(String(data)) as Json));
  }

  static async start(): Promise<Browser> {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), "daily-chrome-"));
    const chrome = spawn(process.env.CHROME ?? "google-chrome", [
      "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--hide-scrollbars",
      "--no-first-run", "--force-color-profile=srgb", "about:blank",
    ]);
    const address = await new Promise<string>((done, fail) => {
      let log = "";
      chrome.stderr?.on("data", (chunk: Buffer) => {
        log += String(chunk);
        const found = /DevTools listening on (ws:\S+)/.exec(log);
        if (found) done(found[1]);
      });
      chrome.on("error", fail);
      chrome.on("exit", () => fail(new Error(`Chrome stopped: ${log.slice(-500)}`)));
    });
    const socket = new WebSocket(address);
    await new Promise((done) => socket.addEventListener("open", done, { once: true }));
    const browser = new Browser(chrome, socket);
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    browser.session = String(sessionId);
    for (const domain of ["Page", "Runtime", "Network", "Log"]) await browser.send(`${domain}.enable`);
    // The live site's visitor counter has no business in a preview.
    await browser.send("Network.setBlockedURLs", { urls: ["*://static.cloudflareinsights.com/*"] });
    return browser;
  }

  private receive(message: Json): void {
    const id = message.id as number | undefined;
    const call = id === undefined ? undefined : this.waiting.get(id);
    if (!call) {
      this.events.push({ method: String(message.method), params: (message.params ?? {}) as Json });
      return;
    }
    this.waiting.delete(id as number);
    const error = message.error as { message: string } | undefined;
    if (error) call.fail(new Error(error.message));
    else call.done((message.result ?? {}) as Json);
  }

  send(method: string, params: Json = {}): Promise<Json> {
    const id = this.next++;
    return new Promise((done, fail) => {
      this.waiting.set(id, { done, fail });
      this.socket.send(JSON.stringify({ id, method, params, ...(this.session ? { sessionId: this.session } : {}) }));
    });
  }

  async run<T>(expression: string): Promise<T> {
    const answer = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    const failed = answer.exceptionDetails as { text: string; exception?: { description?: string } } | undefined;
    if (failed) throw new Error(failed.exception?.description ?? failed.text);
    return (answer.result as { value: T }).value;
  }

  async open(url: string, screen: Screen, scheme: "light" | "dark", reduced = false): Promise<void> {
    await this.send("Emulation.setDeviceMetricsOverride", { ...screen, deviceScaleFactor: 1 });
    await this.send("Emulation.setEmulatedMedia", {
      features: [
        { name: "prefers-color-scheme", value: scheme },
        { name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" },
      ],
    });
    await this.send("Page.navigate", { url });
    await wait(150);
    await this.run(`new Promise(done => document.readyState === "complete" ? done() : addEventListener("load", done))`);
    await this.run("document.fonts.ready.then(() => true)");
    await wait(250);
  }

  async shot(options: { full?: boolean; clip?: Json; quality?: number } = {}): Promise<string> {
    const { full = false, clip, quality = 72 } = options;
    const area = clip ?? (full ? await this.run<Json>(
      "({ x: 0, y: 0, scale: 1, width: innerWidth, height: Math.min(document.documentElement.scrollHeight, 6000) })",
    ) : undefined);
    const { data } = await this.send("Page.captureScreenshot", {
      format: "jpeg", quality, captureBeyondViewport: full, ...(area ? { clip: area } : {}),
    });
    return String(data);
  }

  stop(): void {
    this.socket.close();
    this.chrome.removeAllListeners("exit");
    this.chrome.kill();
  }
}

/** Shows only the artwork and returns where it is on the first screen, or null if it isn't. */
const ISOLATE_ART = `(() => {
  const art = [...document.querySelectorAll('[data-testid="hero-art"] svg, [data-testid="hero-art"] canvas')]
    .map(el => el.getBoundingClientRect()).filter(r => r.width > 8 && r.height > 8 && r.top < innerHeight)[0];
  if (!art) return null;
  const style = document.createElement("style");
  style.textContent = '*{transition:none!important}body *{visibility:hidden!important}[data-testid="hero-art"],[data-testid="hero-art"] *{visibility:visible!important}';
  document.head.append(style);
  const x = Math.max(0, art.left), y = Math.max(0, art.top);
  return { x, y, scale: 1, width: Math.min(innerWidth, art.right) - x, height: Math.min(innerHeight, art.bottom) - y };
})()`;

/** Text that is hard to read: contrast under 4.5, or under 3 for large text. Text over pictures isn't judged. */
const LOW_CONTRAST = `(() => {
  const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const rgba = color => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = color; pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data]; };
  const light = ([r, g, b]) => [r, g, b].map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const behind = el => { for (let e = el; e; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.backgroundImage !== "none") return null;
    const c = rgba(s.backgroundColor);
    if (c[3] === 255) return c;
    if (c[3] > 0) return null;
  } return rgba("white"); };
  const found = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement, text = walk.currentNode.textContent.trim();
    if (!text || el.closest("[aria-hidden=true], script, style") || !el.getClientRects().length) continue;
    const s = getComputedStyle(el), back = behind(el);
    if (!back || s.visibility === "hidden") continue;
    const [a, b] = [light(rgba(s.color)), light(back)].sort((p, q) => q - p);
    const ratio = (a + .05) / (b + .05), size = parseFloat(s.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) found.push(text.slice(0, 40) + " (" + ratio.toFixed(1) + ")");
  }
  return [...new Set(found)];
})()`;

/**
 * Compares pictures in the page: each becomes a small map of its edges,
 * and two maps are as alike as their correlation, 0 to 1. Colour is left
 * out on purpose, so a recoloured copy still counts as a copy.
 */
const COMPARE = `async (first, others) => {
  const W = 64, H = 40;
  const edges = async data => {
    const img = new Image(); img.src = "data:image/jpeg;base64," + data; await img.decode();
    const pen = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d");
    pen.imageSmoothingQuality = "high"; pen.drawImage(img, 0, 0, W, H);
    const px = pen.getImageData(0, 0, W, H).data;
    const grey = (x, y) => { const i = (Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4; return .3 * px[i] + .59 * px[i + 1] + .11 * px[i + 2]; };
    const map = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) map.push(Math.hypot(grey(x + 1, y) - grey(x - 1, y), grey(x, y + 1) - grey(x, y - 1)));
    const mean = map.reduce((a, b) => a + b, 0) / map.length; return map.map(v => v - mean);
  };
  const alike = (a, b) => { let ab = 0, aa = 0, bb = 0; a.forEach((v, i) => { ab += v * b[i]; aa += v * v; bb += b[i] * b[i]; }); return aa && bb ? Math.max(0, ab / Math.sqrt(aa * bb)) : 0; };
  const mine = await edges(first); const out = [];
  for (const other of others) out.push(alike(mine, await edges(other)));
  return out;
}`;

/** Share of pixels that differ between two pictures of the same size. */
const CHANGED = `async (a, b) => {
  const pixels = async data => { const img = new Image(); img.src = "data:image/jpeg;base64," + data; await img.decode();
    const pen = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height }).getContext("2d");
    pen.drawImage(img, 0, 0); return pen.getImageData(0, 0, img.width, img.height).data; };
  const [p, q] = [await pixels(a), await pixels(b)]; let changed = 0;
  for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 60) changed++;
  return changed / (p.length / 4);
}`;

interface Look {
  label: string;
  url: string;
  page: string;
  art: string | null;
}

async function photograph(browser: Browser, label: string, url: string): Promise<Look> {
  await browser.open(url, DESKTOP, "light");
  const page = await browser.shot();
  const clip = await browser.run<Json | null>(ISOLATE_ART);
  return { label, url, page, art: clip ? await browser.shot({ clip }) : null };
}

/** How much of the artwork changes in a few seconds. */
async function motion(browser: Browser, url: string, reduced: boolean): Promise<number> {
  await browser.open(url, DESKTOP, "light", reduced);
  const clip = await browser.run<Json | null>(ISOLATE_ART);
  if (!clip) return 0;
  const before = await browser.shot({ clip, quality: 90 });
  await wait(MOTION_GAP_MS);
  const after = await browser.shot({ clip, quality: 90 });
  return browser.run<number>(`(${CHANGED})(${JSON.stringify(before)}, ${JSON.stringify(after)})`);
}

const compare = (browser: Browser, first: string, others: string[]) =>
  browser.run<number[]>(`(${COMPARE})(${JSON.stringify(first)}, ${JSON.stringify(others)})`);

async function contactSheet(browser: Browser, title: string, tiles: { label: string; picture: string }[]): Promise<string> {
  const cells = tiles.map(
    ({ label, picture }, i) =>
      `<figure style="margin:0;${i === 0 ? "outline:6px solid #d00" : ""}"><img style="width:100%;aspect-ratio:16/10;object-fit:cover;object-position:top;display:block" src="data:image/jpeg;base64,${picture}">` +
      `<figcaption style="font:600 15px sans-serif;padding:6px 2px 14px">${label.replace(/[<&]/g, "")}</figcaption></figure>`,
  );
  const html = `<body style="margin:20px;background:#fff;color:#111"><h1 style="font:700 22px sans-serif">${title}</h1><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px">${cells.join("")}</div>`;
  await browser.send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 900, mobile: false, deviceScaleFactor: 1 });
  await browser.run(`document.open(); document.write(${JSON.stringify(html)}); document.close(); Promise.all([...document.images].map(i => i.decode())).then(() => true)`);
  return browser.shot({ full: true, quality: 78 });
}

/**
 * Logs how alike the recent looks are to each other. Two days of one
 * style should sit above the limits in src/lib/daily/report.ts and
 * different styles below, which is how those limits were chosen.
 */
async function printSpread(browser: Browser, looks: Look[]): Promise<void> {
  for (const [i, look] of looks.entries()) {
    const older = looks.slice(i + 1);
    const pages = await compare(browser, look.page, older.map((l) => l.page));
    const arts = look.art ? await compare(browser, look.art, older.map((l) => l.art ?? l.page)) : [];
    older.forEach((other, j) =>
      console.log(`spread\t${look.label}\t${other.label}\t${pages[j].toFixed(2)}\t${(arts[j] ?? 0).toFixed(2)}`),
    );
  }
}

interface Options {
  id: string;
  commit: string;
  out: string;
  archive: string;
  to: string;
}

function recentPages(archive: string, id: string): { label: string; path: string }[] {
  const before = isDayId(id) ? id : addDays(siteDay(), 1);
  const after = addDays(before, -RECENT_DAYS - 1);
  const file = path.join(archive, "manifest.json");
  if (!fs.existsSync(file)) return [];
  return parseManifest(fs.readFileSync(file, "utf8"))
    .filter((e) => e.day < before && e.day > after)
    .map((e) => ({ label: `${e.day} ${e.speciesName}`, path: `/archive/${e.folder}` }));
}

/** Requests that left the page's own server, and errors the page logged. */
function readEvents(browser: Browser, home: string): Pick<Measured, "outsideRequests" | "errors"> {
  const requests = browser.events
    .filter((e) => e.method === "Network.requestWillBeSent")
    .map((e) => (e.params.request as { url: string }).url)
    .filter((url) => /^https?:/.test(url) && !url.startsWith(home) && !url.includes("cloudflareinsights"));
  const errors = browser.events
    .filter((e) => e.method === "Runtime.exceptionThrown")
    .map((e) => (e.params.exceptionDetails as { text: string }).text);
  return { outsideRequests: [...new Set(requests)], errors: [...new Set(errors)] };
}

async function takeAll(browser: Browser, home: string, options: Options): Promise<Report> {
  const { id, to } = options;
  const dir = path.join(to, id);
  fs.mkdirSync(dir, { recursive: true });
  const save = (name: string, data: string) => fs.writeFileSync(path.join(dir, `${name}.jpg`), Buffer.from(data, "base64"));

  const lowContrast: string[] = [];
  let phoneOverflow = 0;
  for (const scheme of ["light", "dark"] as const) {
    await browser.open(`${home}/`, DESKTOP, scheme);
    save(`desktop-${scheme}`, await browser.shot({ full: true }));
    lowContrast.push(...(await browser.run<string[]>(LOW_CONTRAST)).map((text) => `${scheme}: ${text}`));
    await browser.open(`${home}/`, PHONE, scheme);
    save(`phone-${scheme}`, await browser.shot({ full: true }));
    phoneOverflow = Math.max(phoneOverflow, await browser.run<number>("document.documentElement.scrollWidth - innerWidth"));
  }
  const seen = readEvents(browser, home);

  const today = await photograph(browser, `${id} (this one)`, `${home}/`);
  const recent: Look[] = [];
  for (const page of recentPages(options.archive, id)) recent.push(await photograph(browser, page.label, home + page.path));

  const moving = await motion(browser, `${home}/`, false);
  const stillMoving = await motion(browser, `${home}/`, true);
  const pages = await compare(browser, today.page, recent.map((r) => r.page));
  const drawn = recent.filter((r) => r.art !== null);
  const arts = today.art ? await compare(browser, today.art, drawn.map((r) => r.art as string)) : [];

  await printSpread(browser, recent);
  const tiles = [today, ...recent];
  save("sheet", await contactSheet(browser, "First screen, newest first", tiles.map((t) => ({ label: t.label, picture: t.page }))));
  const artTiles = tiles.filter((t) => t.art).map((t) => ({ label: t.label, picture: t.art as string }));
  if (artTiles.length > 0) save("sheet-art", await contactSheet(browser, "Artwork alone, newest first", artTiles));

  return judge({
    id,
    commit: options.commit,
    pageBytes: fs.statSync(path.join(options.out, "index.html")).size,
    pageLimit: MAX_PAGE_BYTES,
    motion: moving,
    motionWhenReduced: stillMoving,
    phoneOverflow,
    lowContrast,
    hasArt: today.art !== null,
    ...seen,
    pages: closest(recent.map((r) => r.label), pages),
    arts: closest(drawn.map((r) => r.label), arts),
  });
}

function option(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

async function main(): Promise<void> {
  const options: Options = {
    id: option("id", ""),
    commit: option("commit", ""),
    out: path.resolve(option("out", "out")),
    archive: path.resolve(option("archive", ".design-archive")),
    to: path.resolve(option("to", "pictures")),
  };
  if (!isDesignId(options.id)) throw new Error("--id must be a date or a trial id");
  const server = await serve(options.out, options.archive);
  const browser = await Browser.start();
  try {
    const report = await takeAll(browser, server.url, options);
    const dir = path.join(options.to, options.id);
    fs.writeFileSync(path.join(dir, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
    fs.writeFileSync(path.join(dir, "report.md"), reportMarkdown(report));
    console.log(reportMarkdown(report));
  } finally {
    browser.stop();
    server.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
