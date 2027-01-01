/**
 * Sketchbook artwork — the name standing on a shelf of drawn things.
 *
 * Everything is drawn by the seeded pen in src/lib/genome/sketch/: the
 * letters, the shelf, and a different set of things each day. A few of
 * them get on with something (steam rises, the cat blinks, the clock
 * ticks) in the stepped way of hand-made animation. The letters never
 * move. In the dark version the lamp is on.
 */
import { createRng } from "@/lib/genome/prng";
import { Pen, rect, type Mark, type Tone } from "@/lib/genome/sketch/pen";
import { tallShelf, wideShelf, type Placed, type Shelf } from "@/lib/genome/sketch/shelf";
import { drawThing, type Layer, type ThingId } from "@/lib/genome/sketch/things";
import { delay, INK, MUTED, PAPER, type ArtProps } from "./palette";

const TONES: Record<Tone, string> = {
  ink: INK,
  paper: PAPER,
  wash: "var(--sketch-wash)",
  tint: "var(--sketch-tint)",
  glow: "var(--sketch-glow)",
  faint: MUTED,
};

function Marks({ marks }: { marks: readonly Mark[] }) {
  return marks.map(({ d, tone, line }, i) =>
    line ? (
      <path key={i} d={d} fill="none" style={{ stroke: TONES[tone] }} strokeWidth={line} strokeLinecap="round" />
    ) : (
      <path key={i} d={d} style={{ fill: TONES[tone] }} fillRule="evenodd" />
    ),
  );
}

/** Each acting layer starts part-way through its loop, so nothing acts in unison. */
function Layers({ layers, beat }: { layers: readonly Layer[]; beat: number }) {
  return layers.map(({ marks, act }, i) => (
    <g key={i} className={act && `sketch-${act}`} style={act && delay(beat * 2.3 + i * 0.9)}>
      <Marks marks={marks} />
    </g>
  ));
}

function Stand({ items }: { items: readonly Placed[] }) {
  return items.map(({ key, x, y, scale, layers }, i) => (
    <g key={key} transform={`translate(${Math.round(x)} ${y}) scale(${scale})`}>
      <Layers layers={layers} beat={i} />
    </g>
  ));
}

function ShelfDrawing({ shelf, className }: { shelf: Shelf; className: string }) {
  return (
    <svg viewBox={`0 0 ${shelf.width} ${shelf.height}`} className={`w-full h-auto ${className}`}>
      <Marks marks={shelf.boards} />
      <Stand items={shelf.things} />
      <Stand items={shelf.letters} />
    </svg>
  );
}

/** The shelf. `name` is drawn in letters; leave it empty for a shelf of things alone. */
export default function SketchbookArt({ seed, name, className = "" }: ArtProps & { name: string }) {
  return (
    <div data-testid="hero-art" data-art="shelf" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <ShelfDrawing shelf={wideShelf(name, seed)} className="hidden md:block" />
      <ShelfDrawing shelf={tallShelf(name, seed)} className="md:hidden" />
    </div>
  );
}

/** One thing on its own, like a study on a page. */
export function SketchStudy({ id, seed, className = "" }: ArtProps & { id: ThingId }) {
  const thing = drawThing(id, seed);
  return (
    <div data-art="study" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <svg viewBox={`0 ${-thing.height - 8} ${thing.width + 4} ${thing.height + 14}`} preserveAspectRatio="xMinYMax meet" className="w-full h-full">
        <Layers layers={thing.layers} beat={id.length} />
      </svg>
    </div>
  );
}

const RULE = { width: 220, height: 12 };

/** A quick line under a heading. */
export function SketchRule({ seed, className = "" }: ArtProps) {
  const pen = new Pen(createRng(`rule|${seed}`));
  pen.stroke([[2, 6], [RULE.width * 0.5, 4], [RULE.width - 3, 7]], 4.5, "wash", 1);
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${RULE.width} ${RULE.height}`} className={className}>
      <Marks marks={pen.marks} />
    </svg>
  );
}

const FRAME = { width: 160, height: 112 };

/** A storyboard frame, with a patch of shade in one corner. */
export function SketchFrame({ seed, className = "" }: ArtProps) {
  const pen = new Pen(createRng(`frame|${seed}`));
  const box = rect(5, 5, FRAME.width - 12, FRAME.height - 12);
  pen.fill(box, "tint", [4, 3]).fill(box, "paper");
  pen.hatch([[[FRAME.width - 54, FRAME.height - 9], [FRAME.width - 9, FRAME.height - 9], [FRAME.width - 9, FRAME.height - 48]]], -48, 6);
  pen.outline(box, 3);
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${FRAME.width} ${FRAME.height}`} className={className}>
      <Marks marks={pen.marks} />
    </svg>
  );
}

/** A swipe of marker to set a button on. */
export function MarkerSwipe({ seed, className = "" }: ArtProps) {
  const rng = createRng(`swipe|${seed}`);
  const pen = new Pen(rng);
  const edge = () => rng.range(0, 7);
  pen.fill([[edge(), 5], [100, rng.range(0, 4)], [200 - edge(), 4], [194 + edge(), 25], [200 - edge(), 47], [100, rng.range(45, 50)], [edge(), 46], [edge(), 26]], "wash");
  return (
    <svg aria-hidden="true" viewBox="0 0 200 50" preserveAspectRatio="none" className={className}>
      <Marks marks={pen.marks} />
    </svg>
  );
}
