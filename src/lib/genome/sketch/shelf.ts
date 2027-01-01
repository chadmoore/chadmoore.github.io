/**
 * The Sketchbook shelf — a name in drawn letters, standing among things.
 *
 * Each word of the name gets a shelf of its own, and the room left over
 * is filled with things from things.ts: different ones each day, in a
 * different order, with the word nearer one end or the other. The lamp
 * is always there, because in the dark version it is the light.
 *
 * Two arrangements come out of the same seed: a wide one, and a tall one
 * for phones where the letters fill the width and the things move to a
 * shelf below. With an empty name the shelf simply holds things.
 */
import { createRng, type Rng } from "../prng";
import { glyph, LETTER_HEIGHT } from "./letters";
import { Pen, place, type Mark, type Pt } from "./pen";
import { drawThing, type Layer, type ThingId } from "./things";

/** Something placed on the page: its layers, and where its left foot stands. */
export interface Placed {
  key: string;
  x: number;
  y: number;
  scale: number;
  layers: Layer[];
}

export interface Shelf {
  width: number;
  height: number;
  boards: Mark[];
  things: Placed[];
  letters: Placed[];
}

/** What may stand on a shelf; the skill studies in things.ts are kept for the skills. */
const SHELF_THINGS: readonly ThingId[] = ["plant", "mug", "cat", "stack", "spines", "robot", "rocket", "planet", "clock", "handheld", "jar"];

interface Plan {
  width: number;
  /** Height from one board to the next. */
  rise: number;
  /** Room under the last board, for anything that hangs. */
  foot: number;
  letterScale: number;
  thingScale: number;
  /** Shelves with no word on them. */
  spare: number;
}

const WIDE: Plan = { width: 1200, rise: 262, foot: 64, letterScale: 1.3, thingScale: 1.12, spare: 0 };
const TALL: Plan = { width: 400, rise: 136, foot: 40, letterScale: 0.6, thingScale: 0.66, spare: 1 };

const LETTER_GAP = 9;
const THING_GAP = 16;
/** Clear space at each end of a board. */
const EDGE = 12;

function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  return items.map((item) => ({ item, r: rng.next() })).sort((a, b) => a.r - b.r).map(({ item }) => item);
}

/** How a day shades its letters. */
type Finish = "marker" | "hatch" | "ink";

function drawLetter(char: string, rng: Rng, finish: Finish, slant: number): Mark[] {
  const g = glyph(char);
  const pen = new Pen(rng, 1);
  const lean = rng.range(-1.6, 1.6);
  const stand = (pts: readonly Pt[]) => place(pts.map(([x, y]): Pt => [x - g.width / 2, y - LETTER_HEIGHT]), g.width / 2, 0, 1, lean);
  const outline = stand(g.outline);
  const holes = g.holes.map(stand);
  const rings = [outline, ...holes];
  if (finish === "marker") pen.marker(rings, slant, "wash", [4, 3]);
  if (finish === "hatch") pen.marker(rings, slant, "tint", [4, 3]).hatch(rings, slant - 8, 8, 1.5);
  if (finish === "ink") pen.hatch(rings, slant, 5.4, 4.6);
  for (const ring of rings) pen.outline(ring, 4.2);
  return pen.marks;
}

interface Word {
  width: number;
  letters: { x: number; marks: Mark[] }[];
}

function drawWord(text: string, rng: Rng, finishes: readonly Finish[], scale: number, slant: number): Word {
  let x = 0;
  const letters = [...text].map((char, i) => {
    const letter = { x, marks: drawLetter(char, rng, finishes[i % finishes.length], slant) };
    x += glyph(char).width * scale + LETTER_GAP * scale;
    return letter;
  });
  return { width: x - LETTER_GAP * scale, letters };
}

/** Takes things from the queue that fit in `room`, and how wide they are together. */
function fillRoom(queue: ThingId[], room: number, scale: number, seed: string): { id: ThingId; width: number }[] {
  const taken: { id: ThingId; width: number }[] = [];
  let used = 0;
  for (const id of [...queue]) {
    const width = drawThing(id, seed).width * scale;
    if (used + width + THING_GAP * scale * (taken.length + 1) > room) continue;
    taken.push({ id, width });
    used += width;
    queue.splice(queue.indexOf(id), 1);
  }
  return taken;
}

function drawBoard(rng: Rng, width: number, y: number, scale: number): Mark[] {
  const pen = new Pen(rng, Math.max(scale, 0.75));
  const deep = 12 * scale;
  pen.fill([[2, y], [width - 2, y], [width - 2, y + deep], [2, y + deep]], "paper");
  pen.stroke([[1, y], [width / 2, y + 1], [width - 1, y]], 3.6, "ink", 0.6);
  pen.stroke([[3, y + deep], [width / 2, y + deep - 0.5], [width - 3, y + deep]], 2.2, "ink", 0.6);
  pen.stroke([[3, y], [3, y + deep]], 2.4).stroke([[width - 3, y], [width - 3, y + deep]], 2.4);
  for (let i = 0; i < 5; i++) {
    const x = rng.range(width * 0.03, width * 0.9);
    pen.stroke([[x, y + deep * 0.5], [x + rng.range(20, 70) * scale, y + deep * 0.56]], 1.2, "faint");
  }
  return pen.marks;
}

function arrange(name: string, seed: string, plan: Plan, label: string): Shelf {
  const rng = createRng(`shelf|${label}|${seed}`);
  // Both arrangements shade the letters alike and draw the same things.
  const day = createRng(`shelf|${seed}`);
  const finishes = shuffled<Finish>(["marker", "hatch", "ink"], day);
  const pattern: Finish[] = day.next() < 0.5 ? [finishes[0]] : ["marker", day.pick(["hatch", "ink"])];
  const slant = day.pick([-62, -48, 52, 64]);
  const queue: ThingId[] = ["lamp", ...shuffled(SHELF_THINGS, day)];
  const words = name.split(" ").filter(Boolean);
  const spare = words.length > 0 ? plan.spare : 1;
  const shelves = words.length + spare;
  const shelf: Shelf = { width: plan.width, height: shelves * plan.rise + plan.foot, boards: [], things: [], letters: [] };
  const lampShelf = spare ? shelves - 1 : day.int(0, words.length - 1);

  for (let row = 0; row < shelves; row++) {
    const y = (row + 1) * plan.rise;
    const word = row < words.length ? drawWord(words[row], rng, pattern, plan.letterScale, slant) : null;
    const room = plan.width - (word ? word.width + 30 * plan.thingScale : 0) - 2 * EDGE;
    const pool = row === lampShelf ? queue : queue.filter((id) => id !== "lamp");
    const taken = fillRoom(pool, room, plan.thingScale, seed);
    for (const { id } of taken) if (queue.includes(id)) queue.splice(queue.indexOf(id), 1);
    const items = shuffled(taken, rng);
    const before = word && items.length > 1 ? rng.int(0, 1) : 0;
    const free = room - items.reduce((sum, t) => sum + t.width, 0);
    const gap = free / (items.length + (word ? 0 : 1));
    let x = EDGE + (word ? 0 : gap / 2);
    const put = ({ id, width }: { id: ThingId; width: number }) => {
      shelf.things.push({ key: id, x, y, scale: plan.thingScale, layers: drawThing(id, seed).layers });
      x += width + gap;
    };
    items.slice(0, before).forEach(put);
    if (word) {
      word.letters.forEach((l, i) => shelf.letters.push({ key: `${row}-${i}`, x: x + l.x, y, scale: plan.letterScale, layers: [{ marks: l.marks }] }));
      x += word.width + 30 * plan.thingScale;
    }
    items.slice(before).forEach(put);
    shelf.boards.push(...drawBoard(rng, plan.width, y, plan.thingScale));
  }
  return shelf;
}

export const wideShelf = (name: string, seed: string): Shelf => arrange(name, seed, WIDE, "wide");
export const tallShelf = (name: string, seed: string): Shelf => arrange(name, seed, TALL, "tall");
