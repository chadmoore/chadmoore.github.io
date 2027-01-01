/**
 * Things that can stand on the Sketchbook shelf.
 *
 * Each one is drawn by a seeded pen from a few outlines, so a plant is a
 * different plant tomorrow. A thing stands at the origin: x runs right
 * from its left edge, y is negative above the shelf and positive below
 * it (the cat's tail hangs down). Parts that do something, like steam or
 * a blinking eye, are kept in their own layer with an `act`; the motion
 * itself is CSS (globals.css, "Sketchbook").
 */
import { createRng, type Rng } from "../prng";
import { arc, Pen, place, rect, type Mark, type Pt } from "./pen";

export type Act = "sway" | "steam" | "tail" | "blink" | "bulb" | "tick" | "hop" | "cells" | "key" | "caret" | "glow";

export interface Layer {
  marks: Mark[];
  act?: Act;
}

export interface Thing {
  width: number;
  height: number;
  layers: Layer[];
}

/** Collects layers in drawing order, each with its own pen. */
class Sheet {
  readonly layers: Layer[] = [];
  constructor(private readonly rng: Rng) {}

  pen(act?: Act, weight = 1): Pen {
    const pen = new Pen(this.rng, weight);
    this.layers.push({ marks: pen.marks, act });
    return pen;
  }
}

type Draw = (rng: Rng, sheet: Sheet) => { width: number; height: number };

/** A closed outline filled with paper, washed a little off register, then inked. */
function solid(pen: Pen, pts: readonly Pt[], tone: "wash" | "tint" | "paper" = "paper", width = 3): void {
  pen.fill(pts, "paper");
  if (tone !== "paper") pen.fill(pts, tone, [4, 3]);
  pen.outline(pts, width);
}

function disc(pen: Pen, cx: number, cy: number, r: number, tone: "wash" | "tint" | "paper" | "ink" = "paper", width = 2.6): void {
  const ring = arc(cx, cy, r, r);
  pen.fill(ring, tone === "ink" ? "ink" : "paper");
  if (tone === "wash" || tone === "tint") pen.fill(ring, tone, [3, 2]);
  pen.loop(ring, width);
}

const lamp: Draw = (rng, sheet) => {
  const elbow: Pt = [rng.range(10, 24), rng.range(-98, -84)];
  const neck: Pt = [rng.range(62, 74), rng.range(-172, -160)];
  const glow = sheet.pen("glow");
  const [nx, ny] = neck;
  glow.fill([[nx - 6, ny + 44], [nx + 50, ny + 36], [nx + 88, -2], [nx - 40, -2]], "glow");
  const pen = sheet.pen();
  pen.stroke([[34, -12], elbow], 3.2).stroke([[41, -12], [elbow[0] + 7, elbow[1] + 2]], 2.4);
  pen.stroke([elbow, neck], 3.2).stroke([[elbow[0] + 4, elbow[1] + 7], [nx + 3, ny + 8]], 2.4);
  disc(pen, elbow[0] + 2, elbow[1] + 2, 7);
  solid(pen, [[6, 0], [10, -9], [26, -14], [50, -14], [66, -9], [70, 0]], "paper");
  pen.hatch([[[40, 0], [44, -13], [64, -9], [69, 0]]], 70, 5);
  const head: Pt[] = [[nx - 12, ny - 8], [nx + 12, ny - 16], [nx + 24, ny - 2], [nx + 54, ny + 32], [nx - 8, ny + 42], [nx - 10, ny + 6]];
  solid(pen, head, "wash");
  pen.hatch([[[nx + 12, ny - 16], [nx + 24, ny - 2], [nx + 54, ny + 32], [nx + 28, ny + 37]]], 62, 6);
  pen.stroke(arc(nx + 23, ny + 37, 12, 9, -10, 172), 2.2);
  return { width: 152, height: 186 };
};

/** One leaf from `root` to `tip`, `fat` units across, with a middle vein. */
function leaf(pen: Pen, root: Pt, tip: Pt, fat: number, tone: "wash" | "tint" | "paper"): void {
  const dx = tip[0] - root[0];
  const dy = tip[1] - root[1];
  const len = Math.hypot(dx, dy) || 1;
  const side = (k: number, t: number): Pt => [root[0] + dx * t - (dy / len) * fat * k, root[1] + dy * t + (dx / len) * fat * k];
  const left: Pt[] = [root, side(0.42, 0.22), side(0.5, 0.48), side(0.3, 0.78), tip];
  const right: Pt[] = [root, side(-0.42, 0.22), side(-0.5, 0.48), side(-0.3, 0.78), tip];
  const shape = [...left, ...right.slice(1, -1).reverse()];
  pen.fill(shape, "paper", [0, 0], true);
  if (tone !== "paper") pen.fill(shape, tone, [3, 2], true);
  pen.stroke(left, 2.5).stroke(right, 2.5).stroke([root, side(0.03, 0.8)], 1.3);
}

function blades(rng: Rng, pen: Pen): void {
  const n = rng.int(5, 7);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    const tip: Pt = [36 + t * 96 + rng.range(-6, 6), -50 - rng.range(58, 112) * (1 - Math.abs(t) * 0.6)];
    leaf(pen, [36 + t * 30, -44], tip, rng.range(13, 18), rng.pick(["wash", "tint", "paper"]));
  }
}

function coins(rng: Rng, pen: Pen): void {
  const n = rng.int(7, 9);
  for (let i = 0; i < n; i++) {
    const a = -160 + (140 * (i + rng.range(0.2, 0.8))) / n;
    const r = rng.range(48, 96);
    const c: Pt = [36 + Math.cos((a * Math.PI) / 180) * r * 0.72, -48 + Math.sin((a * Math.PI) / 180) * r];
    pen.stroke([[36, -44], [(36 + c[0]) / 2 + rng.range(-5, 5), (c[1] - 44) / 2 - 4], c], 2);
    disc(pen, c[0], c[1], rng.range(11, 16), rng.pick(["wash", "tint", "wash"]), 2.3);
  }
}

function trailing(rng: Rng, pen: Pen): void {
  const n = rng.int(4, 5);
  for (let i = 0; i < n; i++) {
    const dir = i % 2 ? 1 : -1;
    const reach = rng.range(28, 50);
    const drop = i < 2 ? rng.range(4, 28) : rng.range(-70, -40);
    const path: Pt[] = [[36, -44], [36 + dir * reach * 0.5, -70 - rng.range(4, 26)], [36 + dir * reach, -50], [36 + dir * (reach + 5), drop]];
    pen.stroke(path, 2);
    for (let k = 1; k < path.length; k++) {
      const [x, y] = path[k];
      leaf(pen, [x, y], [x + dir * rng.range(10, 20), y + rng.range(14, 24)], rng.range(15, 20), rng.pick(["wash", "tint"]));
      const [px, py] = path[k - 1];
      leaf(pen, [(x + px) / 2, (y + py) / 2], [(x + px) / 2 - dir * 12, (y + py) / 2 + 18], 15, rng.pick(["wash", "paper"]));
    }
  }
}

const plant: Draw = (rng, sheet) => {
  (rng.pick([blades, coins, trailing]))(rng, sheet.pen("sway"));
  const pen = sheet.pen();
  const pot: Pt[] = [[12, -38], [60, -38], [53, 0], [19, 0]];
  solid(pen, pot, rng.pick(["paper", "tint"]));
  solid(pen, rect(8, -48, 56, 11), "paper");
  pen.hatch([[[42, -36], [59, -36], [52, 0], [38, 0]]], 62, 5);
  return { width: 72, height: 160 };
};

const mug: Draw = (rng, sheet) => {
  const steam = sheet.pen("steam");
  for (const x of [20, 36]) {
    const h = rng.range(26, 38);
    steam.stroke([[x, -64], [x + 6, -64 - h * 0.35], [x - 4, -64 - h * 0.7], [x + 3, -64 - h]], 2);
  }
  const pen = sheet.pen();
  pen.stroke(arc(54, -28, 17, 15, -96, 96), 3).stroke(arc(53, -28, 10, 9, -96, 96), 2.2);
  const body: Pt[] = [[4, -54], [54, -54], [50, 0], [9, 0]];
  solid(pen, body);
  const stripe = rng.int(0, 2);
  if (stripe === 0) pen.fill(rect(7, -38, 44, 18), "wash", [1, 0]);
  if (stripe === 1) for (const [x, y] of [[17, -36], [33, -40], [26, -22], [42, -24], [14, -14], [34, -9]]) pen.fill(arc(x, y, 4, 4), "wash");
  if (stripe === 2) pen.fill(body, "wash", [3, 2]);
  pen.hatch([[[38, -52], [53, -52], [49, 0], [36, 0]]], 64, 5);
  pen.fill(arc(29, -54, 25, 6), "paper").loop(arc(29, -54, 25, 6), 2.6);
  pen.hatch([arc(29, -53, 20, 4)], 4, 3, 1.2);
  return { width: 74, height: 104 };
};

const CAT: Pt[] = [
  [8, 0], [2, -18], [6, -42], [22, -62], [13, -74], [11, -92], [13, -118], [13, -118], [29, -105], [51, -105],
  [67, -118], [67, -118], [69, -92], [67, -74], [58, -62], [74, -42], [78, -18], [72, 0], [72, 0], [8, 0],
];

const cat: Draw = (rng, sheet) => {
  const flip = rng.next() < 0.5;
  const turn = (pts: readonly Pt[]): Pt[] => (flip ? pts.map(([x, y]): Pt => [80 - x, y]) : [...pts]);
  const tail = sheet.pen("tail");
  tail.stroke(turn([[64, -8], [80, 4], [82, 26], [74, 44], [80, 62], [90, 66]]), 11);
  const pen = sheet.pen();
  pen.fill(turn(CAT), "ink", [0, 0], true);
  pen.stroke(turn([[30, -2], [31, -16], [28, -30]]), 1.8, "paper").stroke(turn([[50, -2], [49, -16], [52, -30]]), 1.8, "paper");
  pen.stroke([[36, -76], [40, -73], [44, -76]], 2.2, "paper");
  for (const s of [-1, 1]) for (const k of [0, 1]) pen.stroke([[40 + s * 10, -75 + k * 4], [40 + s * 27, -78 + k * 8]], 1.2, "paper");
  const eyes = sheet.pen("blink");
  for (const s of [-1, 1]) {
    eyes.fill(arc(40 + s * 11, -86, 6.5, 5.5), "wash");
    eyes.fill(arc(40 + s * 11, -86, 1.8, 4.6), "ink");
  }
  return { width: 86, height: 116 };
};

const stack: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  let y = 0;
  const n = rng.int(3, 5);
  for (let i = 0; i < n; i++) {
    const h = rng.range(15, 24);
    const w = rng.range(84, 116);
    const x = (120 - w) / 2 + rng.range(-5, 5);
    const book = rect(x, y - h, w, h);
    const look = i % 3;
    solid(pen, book, look === 0 ? "wash" : look === 1 ? "paper" : "tint", 2.8);
    if (look === 1) pen.hatch([rect(x + 2, y - h + 2, w * 0.24, h - 3)], 58, 4.5);
    else pen.stroke([[x + 12, y - h + 1], [x + 12, y - 1]], 2).stroke([[x + 18, y - h + 1], [x + 18, y - 1]], 1.4);
    pen.stroke([[x + w * 0.45, y - h / 2], [x + w * rng.range(0.7, 0.85), y - h / 2]], 2);
    y -= h;
  }
  return { width: 120, height: -y };
};

const spines: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  let x = 0;
  const n = rng.int(3, 4);
  let tallest = 0;
  for (let i = 0; i <= n; i++) {
    const w = rng.range(17, 28);
    const h = rng.range(92, 142);
    const lean = i === n ? -rng.range(9, 14) : 0;
    const book = place(rect(0, -h, w, h), x + (lean ? 24 : 0), 0, 1, lean);
    const tone = (["wash", "paper", "tint", "paper"] as const)[(i + n) % 4];
    solid(pen, book, tone, 2.8);
    const band = (k: number) => place([[2, -h * k], [w - 2, -h * k]], x + (lean ? 24 : 0), 0, 1, lean);
    pen.stroke(band(0.84), 2).stroke(band(0.79), 1.4).stroke(band(0.14), 2);
    if (tone === "paper") pen.hatch([place(rect(w * 0.55, -h * 0.76, w * 0.4, h * 0.58), x + (lean ? 24 : 0), 0, 1, lean)], 60, 5);
    x += w + 1;
    tallest = Math.max(tallest, h);
  }
  return { width: x + 24, height: tallest };
};

const robot: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  const hw = rng.range(46, 58);
  const mid = 40;
  pen.stroke([[mid, -112], [mid + 2, -128]], 2.4);
  solid(pen, rect(mid - 21, -20, 14, 18), "paper", 2.6);
  solid(pen, rect(mid + 7, -20, 14, 18), "paper", 2.6);
  solid(pen, rect(mid - 25, -7, 20, 7), "paper", 2.6);
  solid(pen, rect(mid + 5, -7, 20, 7), "paper", 2.6);
  for (const s of [-1, 1]) {
    pen.stroke([[mid + s * 27, -62], [mid + s * 38, -48], [mid + s * 35, -32]], 3.4);
    disc(pen, mid + s * 35, -28, 5.5, "paper", 2.2);
  }
  const body = rect(mid - 27, -70, 54, 50);
  solid(pen, body, rng.pick(["wash", "tint"]));
  solid(pen, rect(mid - 17, -60, 34, 18), "paper", 2.2);
  pen.stroke([[mid - 12, -48], [mid - 5, -54], [mid + 2, -47], [mid + 12, -55]], 1.8);
  pen.hatch([rect(mid + 12, -40, 14, 19)], 62, 5);
  const head = rect(mid - hw / 2, -112, hw, 36);
  solid(pen, head);
  pen.hatch([rect(mid + hw / 2 - 11, -111, 10, 34)], 62, 5);
  pen.stroke([[mid - 9, -84], [mid + 9, -84]], 2.4);
  const eyes = sheet.pen("blink");
  for (const s of [-1, 1]) eyes.fill(arc(mid + s * 11 - 2, -97, 5, 5.5), "ink");
  const bulb = sheet.pen("bulb");
  bulb.fill(arc(mid + 2, -133, 6, 6), "wash").loop(arc(mid + 2, -133, 6, 6), 2);
  return { width: 82, height: 138 };
};

const rocket: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  const fat = rng.range(20, 26);
  const m = 46;
  for (const s of [-1, 1]) {
    solid(pen, [[m + s * fat * 0.8, -72], [m + s * (fat + 20), -38], [m + s * (fat + 18), -12], [m + s * fat * 0.6, -34]], "wash");
  }
  pen.stroke([[m - 10, -26], [m - 18, 0]], 2.6).stroke([[m + 10, -26], [m + 18, 0]], 2.6).stroke([[m, -28], [m, 0]], 2.2);
  const right: Pt[] = [[m, -174], [m + fat * 0.6, -148], [m + fat, -108], [m + fat * 0.96, -66], [m + fat * 0.6, -30]];
  const hull = [...right, ...right.slice(1).reverse().map(([x, y]): Pt => [2 * m - x, y])];
  pen.fill(hull, "paper");
  pen.fill([[m, -174], [m + fat * 0.62, -146], [m - fat * 0.62, -146]], "wash", [3, 2]);
  pen.hatch([[[m + fat * 0.35, -142], [m + fat * 0.66, -142], [m + fat, -108], [m + fat * 0.96, -66], [m + fat * 0.6, -30], [m + fat * 0.3, -30]]], 64, 5.5);
  pen.stroke(right, 3).stroke(right.map(([x, y]): Pt => [2 * m - x, y]), 3);
  pen.stroke([[m - fat * 0.62, -146], [m, -142], [m + fat * 0.62, -146]], 2.2).stroke([[m - fat * 0.6, -30], [m, -27], [m + fat * 0.6, -30]], 2.8);
  disc(pen, m, -112, fat * 0.44, "tint", 2.6);
  for (let y = -84; y <= -60; y += 12) pen.stroke([[m - 6, y], [m + 5, y]], 1.6);
  return { width: 92, height: 174 };
};

const planet: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  const r = rng.range(32, 40);
  const [cx, cy]: Pt = [64, -46 - r];
  const tilt = rng.range(-24, -12);
  const ring = (k: number, from: number, to: number) => place(arc(0, 0, r * 1.72 * k, r * 0.42 * k, from, to), cx, cy, 1, tilt);
  solid(pen, [[40, 0], [46, -8], [82, -8], [88, 0]], "paper");
  pen.stroke([[64, -8], [64, cy + r]], 3.4);
  pen.stroke(ring(1, 178, 362), 2.6).stroke(ring(0.8, 184, 356), 1.8);
  const ball = arc(cx, cy, r, r);
  pen.fill(ball, "paper").fill(ball, "wash", [4, 3], true);
  const shade = [...arc(cx, cy, r, r, -50, 130), ...arc(cx - r * 0.42, cy - r * 0.34, r * 1.02, r * 1.02, 118, -38)];
  pen.hatch([shade], 50, 5).loop(ball, 3);
  const front = [...ring(1, 0, 180), ...ring(0.8, 180, 0)];
  pen.fill(front, "paper").stroke(ring(1, -4, 184), 2.8).stroke(ring(0.8, -2, 182), 2);
  return { width: 130, height: 46 + 2 * r };
};

const clock: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  const [cx, cy]: Pt = [44, -46];
  pen.stroke([[22, -16], [14, 0]], 3.6).stroke([[66, -16], [74, 0]], 3.6);
  for (const s of [-1, 1]) {
    const bell = place([...arc(0, 0, 16, 13, 180, 360)], cx + s * 23, cy - 32, 1, s * 36);
    pen.fill(bell, "paper").fill(bell, "wash", [3, 2]).outline(bell, 2.6);
  }
  pen.stroke([[cx, cy - 36], [cx, cy - 46]], 3).stroke([[cx - 7, cy - 47], [cx + 7, cy - 47]], 4);
  disc(pen, cx, cy, 37, "paper", 3.2);
  pen.loop(arc(cx, cy, 30, 30), 1.6);
  for (let a = 0; a < 360; a += 30) {
    const c = Math.cos((a * Math.PI) / 180);
    const s = Math.sin((a * Math.PI) / 180);
    const inner = a % 90 ? 24 : 20;
    pen.stroke([[cx + c * inner, cy + s * inner], [cx + c * 27, cy + s * 27]], a % 90 ? 1.4 : 2.4);
  }
  const hour = rng.range(0, 360);
  pen.stroke([[cx, cy], [cx + Math.cos((hour * Math.PI) / 180) * 14, cy + Math.sin((hour * Math.PI) / 180) * 16]], 3.8);
  const hand = sheet.pen("tick");
  hand.stroke([[cx, cy], [cx + 0.3, cy - 12], [cx, cy - 23]], 2.6, "wash", 0.1);
  sheet.pen().fill(arc(cx, cy, 3.2, 3.2), "ink");
  return { width: 88, height: 96 };
};

const handheld: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  const back = rng.pick(["wash", "tint"] as const);
  const body: Pt[] = [[14, -66], [108, -66], [120, -56], [122, -14], [110, 0], [12, 0], [0, -14], [2, -56]];
  solid(pen, body, back);
  solid(pen, rect(32, -57, 58, 44), "paper", 2.4);
  pen.fill([[13, -31], [13, -38], [19, -38], [19, -31], [26, -31], [26, -25], [19, -25], [19, -18], [13, -18], [13, -25], [6, -25], [6, -31]], "ink");
  for (const [x, y] of [[106, -42], [106, -20], [98, -31], [114, -31]]) disc(pen, x, y, 4.2, "paper", 1.8);
  const ground: Pt[] = [[34, -20], [46, -22], [56, -30], [66, -22], [88, -21]];
  pen.stroke(ground, 2);
  for (const x of [41, 52, 79]) pen.fill(arc(x, rng.range(-52, -44), 1.6, 1.6), "ink");
  sheet.pen("hop").fill(rect(42, -33, 8, 8), "ink");
  return { width: 122, height: 66 };
};

const jar: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  const n = rng.int(4, 6);
  for (let i = 0; i < n; i++) {
    const x = 24 + (i * 32) / (n - 1);
    const lean = (i / (n - 1) - 0.5) * 26 + rng.range(-3, 3);
    const h = rng.range(78, 112);
    const put = (pts: readonly Pt[]) => place(pts, x, -12, 1, lean);
    const shaft = put(rect(-4, -h, 8, h));
    solid(pen, shaft, rng.pick(["wash", "tint", "paper"]), 2.3);
    const point: Pt[] = put([[-4, -h], [4, -h], [0, -h - 13]]);
    solid(pen, point, "paper", 2);
    pen.fill(put([[-1.8, -h - 8], [1.8, -h - 8], [0, -h - 13]]), "ink");
  }
  const glass: Pt[] = [[14, -58], [66, -58], [63, 0], [17, 0]];
  solid(pen, glass, "paper");
  pen.stroke([[15, -50], [65, -50]], 1.8);
  pen.hatch([[[48, -48], [64, -48], [62, -1], [46, -1]]], 62, 5);
  pen.stroke([[24, -40], [25, -12]], 1.6);
  return { width: 82, height: 124 };
};

/** An app window with its parts nested inside, and a cursor typing. */
const screen: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  const frame = rect(4, -150, 200, 142);
  solid(pen, frame, "paper", 3.4);
  pen.fill(rect(5, -149, 198, 20), "wash", [2, 1]);
  pen.stroke([[4, -128], [204, -128]], 2.6);
  for (const x of [16, 28, 40]) disc(pen, x, -139, 3.6, "paper", 1.8);
  const left = rng.next() < 0.5;
  const side = left ? 16 : 140;
  const main = left ? 78 : 16;
  solid(pen, rect(side, -117, 52, 98), "tint", 2.4);
  for (let y = -102; y < -28; y += rng.range(13, 18)) pen.stroke([[side + 9, y], [side + rng.range(26, 43), y]], 2);
  solid(pen, rect(main, -117, 114, 40), "paper", 2.4);
  pen.stroke([[main + 12, -102], [main + 62, -102]], 3.2).stroke([[main + 12, -90], [main + rng.range(76, 98), -90]], 1.8);
  for (const k of [0, 1, 2]) {
    solid(pen, rect(main + k * 40, -66, 34, 46), k === 1 ? "wash" : "paper", 2.4);
    if (k !== 1) pen.hatch([rect(main + k * 40 + 2, -64, 30, 24)], rng.pick([35, 60]), 5);
    pen.stroke([[main + k * 40 + 7, -28], [main + k * 40 + 24, -28]], 1.8);
  }
  sheet.pen("caret").fill(rect(main + 68, -109, 4, 14), "ink");
  return { width: 208, height: 152 };
};

/** Corner of a block of data seen from above: across, back and up. */
const iso = (i: number, j: number, h: number): Pt => [104 + (i - j) * 33, -4 - (6 - i - j) * 16 - h];

/** Data as a little city: a grid of columns, the tallest picked out, with the selection moving on. */
const columns: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  const n = 3;
  const ground = [iso(0, 0, 0), iso(n, 0, 0), iso(n, n, 0), iso(0, n, 0)];
  pen.fill(ground, "paper").outline(ground, 2.4);
  const sites = Array.from({ length: n * n }, (_, k) => ({ i: Math.floor(k / n), j: k % n })).sort((a, b) => a.i + a.j - (b.i + b.j));
  // Tall at the back, low in front, so every top can be seen.
  const tall = (i: number, j: number) => 12 + (4 - i - j) * 11 + rng.range(0, 36);
  const chosen = new Set(Array.from({ length: 2 }, () => rng.int(0, sites.length - 1)));
  sites.forEach(({ i, j }, k) => {
    const h = tall(i, j);
    const [a, b] = [0.14, 0.86];
    const top = [iso(i + a, j + a, h), iso(i + b, j + a, h), iso(i + b, j + b, h), iso(i + a, j + b, h)];
    const left = [iso(i + a, j + b, h), iso(i + b, j + b, h), iso(i + b, j + b, 0), iso(i + a, j + b, 0)];
    const right = [iso(i + b, j + a, h), iso(i + b, j + b, h), iso(i + b, j + b, 0), iso(i + b, j + a, 0)];
    const at = sheet.pen();
    at.fill(left, chosen.has(k) ? "wash" : "paper").fill(right, chosen.has(k) ? "wash" : "paper").fill(top, chosen.has(k) ? "tint" : "paper");
    if (k % 3 === 1 && !chosen.has(k)) sheet.pen("cells").fill(left, "wash").fill(right, "wash");
    const line = sheet.pen();
    line.hatch([right], 64, 4.5, 1.1).outline(top, 1.9);
    line.outline(left, 2).outline(right, 2);
  });
  return { width: 208, height: 150 };
};

/** A padlock with its key on a loop of string. */
const lock: Draw = (rng, sheet) => {
  const pen = sheet.pen();
  pen.stroke([[26, -82], [26, -112], ...arc(62, -112, 36, 36, 180, 360), [98, -82]], 4).stroke([[42, -82], [42, -112], ...arc(62, -112, 20, 21, 180, 360), [82, -82]], 3);
  pen.hatch([[[84, -84], [84, -112], [96, -112], [96, -84]]], 60, 5);
  const body = rect(4, -84, 116, 84);
  solid(pen, body, "wash", 3.6);
  pen.hatch([rect(88, -82, 31, 81)], 62, 6);
  pen.fill([...arc(62, -50, 12, 12, 120, 420), [72, -18], [52, -18]], "paper");
  pen.stroke([...arc(62, -50, 12, 12, 120, 420), [71, -18], [53, -18], [56, -40]], 2.6);
  const key = sheet.pen("key");
  const turn = rng.range(8, 20);
  const put = (pts: readonly Pt[]) => place(pts, 166, -92, 1, turn);
  key.stroke([[98, -112], [124, -136], [150, -128], [166, -112]], 1.8);
  const shaft = put([[-5, 18], [5, 18], [5, 60], [20, 60], [20, 68], [13, 68], [13, 76], [20, 76], [20, 84], [-5, 84]]);
  key.fill(shaft, "paper").outline(shaft, 2.6);
  key.fill(put(arc(0, 0, 21, 21)), "paper").fill(put(arc(0, 0, 21, 21)), "tint", [3, 2]).loop(put(arc(0, 0, 21, 21)), 3);
  key.fill(put(arc(0, -4, 8, 8)), "paper").loop(put(arc(0, -4, 8, 8)), 2.2);
  return { width: 208, height: 150 };
};

export const THINGS = { lamp, plant, mug, cat, stack, spines, robot, rocket, planet, clock, handheld, jar, screen, columns, lock } satisfies Record<string, Draw>;
export type ThingId = keyof typeof THINGS;

/** Draws one thing. The same seed always gives the same drawing. */
export function drawThing(id: ThingId, seed: string): Thing {
  const rng = createRng(`thing|${id}|${seed}`);
  const sheet = new Sheet(rng);
  const size = (THINGS[id] as Draw)(rng, sheet);
  return { ...size, layers: sheet.layers };
}
