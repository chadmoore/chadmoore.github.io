/**
 * Tests for the Sketchbook shelf: letters, things, studies and how they are set out.
 */
import { canLetter, glyph } from "@/lib/genome/sketch/letters";
import { tallShelf, wideShelf, type Shelf } from "@/lib/genome/sketch/shelf";
import { studiesFor } from "@/lib/genome/sketch/studies";
import { drawThing, THINGS, type ThingId } from "@/lib/genome/sketch/things";
import content from "../../../../content/content.json";

const NAME = content.site.name;
const SEEDS = Array.from({ length: 40 }, (_, i) => `2027-02-${i}|post`);
const ids = Object.keys(THINGS) as ThingId[];
const keys = (items: { key: string }[]) => items.map((t) => t.key);

describe("letters", () => {
  it("can draw the site's name", () => {
    expect(canLetter(NAME)).toBe(true);
  });

  it("says so when a name has a letter it can't draw", () => {
    expect(canLetter("Zoë")).toBe(false);
  });
});

describe("things", () => {
  it.each(ids)("%s draws clean paths and repeats itself for a seed", (id) => {
    const thing = drawThing(id, "a");
    expect(thing).toEqual(drawThing(id, "a"));
    const marks = thing.layers.flatMap((l) => l.marks);
    expect(marks.length).toBeGreaterThan(3);
    for (const { d } of marks) expect(d).not.toMatch(/NaN|Infinity|undefined/);
  });

  it("are drawn anew each day", () => {
    for (const id of ids) expect(drawThing(id, "a")).not.toEqual(drawThing(id, "b"));
  });
});

describe.each([
  ["wide", wideShelf],
  ["tall", tallShelf],
])("the %s shelf", (_label, build) => {
  const shelves = SEEDS.map((seed) => build(NAME, seed));

  it("letters the whole name, left to right on one shelf per word", () => {
    for (const shelf of shelves) {
      expect(shelf.letters).toHaveLength(NAME.replace(/\s/g, "").length);
      const rows = new Map<number, number[]>();
      shelf.letters.forEach((l) => rows.set(l.y, [...(rows.get(l.y) ?? []), l.x]));
      expect([...rows.values()].map((r) => r.length)).toEqual(NAME.split(" ").map((w) => w.length));
      for (const xs of rows.values()) expect(xs).toEqual([...xs].sort((a, b) => a - b));
    }
  });

  it("keeps everything on the boards, and nothing on top of a letter", () => {
    shelves.forEach((shelf: Shelf, i) => {
      const spans = [
        ...shelf.things.map((t) => ({ y: t.y, from: t.x, to: t.x + drawThing(t.key as ThingId, SEEDS[i]).width * t.scale })),
        ...shelf.letters.map((l) => {
          const char = NAME.split(" ")[Number(l.key.split("-")[0])][Number(l.key.split("-")[1])];
          return { y: l.y, from: l.x, to: l.x + glyph(char).width * l.scale };
        }),
      ].sort((a, b) => a.y - b.y || a.from - b.from);
      spans.forEach((s, k) => {
        expect(s.from).toBeGreaterThanOrEqual(0);
        expect(s.to).toBeLessThanOrEqual(shelf.width);
        if (k > 0 && spans[k - 1].y === s.y) expect(s.from).toBeGreaterThanOrEqual(spans[k - 1].to);
      });
    });
  });

  it("always has the lamp, and never the same thing twice", () => {
    for (const shelf of shelves) {
      expect(keys(shelf.things)).toContain("lamp");
      expect(new Set(keys(shelf.things)).size).toBe(shelf.things.length);
    }
  });

  it("is set out differently from day to day", () => {
    expect(new Set(shelves.map((s) => keys(s.things).join())).size).toBeGreaterThan(SEEDS.length * 0.8);
  });

  it("holds only things when there is no name to letter", () => {
    const shelf = build("", "a");
    expect(shelf.letters).toHaveLength(0);
    expect(shelf.things.length).toBeGreaterThan(1);
  });
});

describe("studiesFor", () => {
  it("gives each of the site's skills a drawing of its own subject", () => {
    expect(studiesFor(content.home.featureCards.map((c) => c.title))).toEqual(["screen", "columns", "lock"]);
  });

  it("gives an unknown skill a drawing no other card has", () => {
    expect(studiesFor(["Identity", "Juggling"])).toEqual(["lock", "columns"]);
  });
});
