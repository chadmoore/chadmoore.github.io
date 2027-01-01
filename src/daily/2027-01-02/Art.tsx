/**
 * The Gatehouse: a three-storey building, one storey for each skill.
 *
 * Teal at the foot is identity: a keyhole gate and a row of arches.
 * Mustard in the middle is analytics: bars on the terrace, a chart on one
 * wall and a hypercube on the other. Coral on top is the frontend: a
 * browser window for a wall. One bright visitor comes in at the gate,
 * takes the stairs up through every storey and goes in at the top door.
 * The seed picks the bars, the lit windows and where the trees stand.
 */
import { createRng, type Rng } from "@/components/daily/kit";
import { Arch, Block, Keyhole, leftWall, outline, Panel, project, rightWall, type Solid, type Vec } from "./Iso";

const GROUND: Solid = { x: 0, y: 0, z: 0, w: 300, d: 300, h: 110 };
const MIDDLE: Solid = { x: 16, y: 16, z: 110, w: 205, d: 205, h: 120 };
const TOP: Solid = { x: 28, y: 28, z: 230, w: 112, d: 112, h: 186 };

interface StairsProps {
  tone: "teal" | "mustard";
  /** The back corner of the flight, at its foot. */
  from: Vec;
  /** The way the flight comes down, and the wall its side shows. */
  along: "x" | "y";
  tread: number;
  width: number;
  rise: number;
}

const STEPS = 10;

/** One flight: a single side wall, then each tread with the riser in front of it. */
function Stairs({ tone, from: [x, y, z], along, tread, width, rise }: StairsProps) {
  const place = (down: number, across: number, up: number): Vec =>
    along === "x" ? [x + down * tread, y + across, z + up] : [x + across, y + down * tread, z + up];
  const level = (i: number) => (rise * (STEPS - i)) / STEPS;
  const steps = Array.from({ length: STEPS }, (_, i) => i);
  const side = steps.flatMap((i) => [place(i, width, level(i)), place(i + 1, width, level(i))]);
  const flat = (i: number, up: number) => [place(i, 0, up), place(i, width, up)];
  return (
    <g className={tone}>
      <polygon className={along === "x" ? "face-left" : "face-right"} points={outline([place(0, width, 0), ...side, place(STEPS, width, 0)])} />
      {steps.map((i) => (
        <g key={i}>
          <polygon className="face-top" points={outline([...flat(i, level(i)), ...flat(i + 1, level(i)).reverse()])} />
          <polygon
            className={along === "x" ? "face-right" : "face-left"}
            points={outline([...flat(i + 1, level(i)), ...flat(i + 1, level(i + 1)).reverse()])}
          />
        </g>
      ))}
    </g>
  );
}

function Tree({ at, height }: { at: Vec; height: number }) {
  const { x, y } = project(at);
  const [top, r] = [y - height, 10];
  const half = (side: 1 | -1) =>
    `M${x} ${top} C${x + side * r} ${top + 6} ${x + side * r * 1.2} ${y - 18} ${x + side * r} ${y - 11} Q${x + side * r * 0.6} ${y - 5} ${x} ${y - 5}Z`;
  return (
    <g className="leaf">
      <ellipse cx={x + 9} cy={y + 1} rx={15} ry={5} className="shade" />
      <path d={`M${x} ${y} V${y - 12}`} className="trunk" strokeWidth={3} />
      <path d={half(-1)} className="face-left" />
      <path d={half(1)} className="face-right" />
    </g>
  );
}

function GroundStorey() {
  const [left, right] = [leftWall(GROUND), rightWall(GROUND)];
  return (
    <>
      <polygon className="shade" points={outline([[300, 300, 0], [300, 0, 0], [410, -20, 0], [410, 250, 0]])} />
      <polygon className="path" points={outline([[196, 300, 0], [248, 300, 0], [248, 372, 0], [196, 372, 0]])} />
      <Block tone="teal" {...GROUND} />
      <Panel wall={left} className="teal face-top" at={[0, 102]} size={[300, 8]} />
      <Panel wall={right} className="teal face-left" at={[0, 102]} size={[300, 8]} />
      <Arch wall={left} className="teal face-right" at={[188, 0]} size={[68, 96]} />
      <Keyhole wall={left} className="glow" at={[222, 64]} r={15} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <Arch wall={right} className="teal face-left" at={[24 + i * 67, 0]} size={[50, 82]} />
          <Arch wall={right} className="hollow" at={[30 + i * 67, 0]} size={[38, 74]} />
        </g>
      ))}
      <Stairs tone="teal" from={[10, 300, 0]} along="x" tread={15} width={34} rise={110} />
    </>
  );
}

/** The chart on the left wall: three peaks, each higher than the one before. */
function chart(rng: Rng): [number, number][] {
  return [30, 56, 40, 74, 56, 90, 99].map((up, i) => [26 + i * 25.5, up + rng.range(-5, 5)]);
}

function Hypercube() {
  const wall = rightWall(MIDDLE);
  const square = (half: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, u]) => wall(50 + a * half, 76 + u * half));
  const [outer, inner] = [square(28), square(13)];
  return (
    <g className="etched" strokeWidth={2.5}>
      <polygon points={outline(outer)} />
      <polygon points={outline(inner)} />
      {outer.map((corner, i) => (
        <polyline key={i} points={outline([corner, inner[i]])} />
      ))}
    </g>
  );
}

/** One bar: it rises and sinks a little, and the clip keeps its foot on the terrace. */
function Bar({ index, height }: { index: number; height: number }) {
  const b: Solid = { x: 32 + index * 31, y: 176, z: 230, w: 20, d: 20, h: height };
  const [left, front, right] = [[b.x, b.y + 20, 230], [b.x + 20, b.y + 20, 230], [b.x + 20, b.y, 230]].map((p) => project(p as unknown as Vec));
  const id = `daily-bar-${index}`;
  return (
    <g>
      <clipPath id={id}>
        <path d={`M${left.x - 1} -400 V${left.y} L${front.x} ${front.y} L${right.x + 1} ${right.y} V-400Z`} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <g className={`bar bar-${index}`}>
          <Block tone={index % 2 ? "teal" : "coral"} {...b} z={b.z - 30} h={height + 30} />
        </g>
      </g>
    </g>
  );
}

function MiddleStorey({ rng }: { rng: Rng }) {
  const [left, right] = [leftWall(MIDDLE), rightWall(MIDDLE)];
  const line = chart(rng);
  return (
    <>
      <Block tone="mustard" {...MIDDLE} />
      <Panel wall={left} className="mustard face-top" at={[0, 112]} size={[205, 8]} />
      <Panel wall={right} className="mustard face-left" at={[0, 112]} size={[205, 8]} />
      <polygon
        className="mustard face-right"
        points={outline([left(26, 16), ...line.map(([a, u]) => left(a, u)), left(179, 16)])}
      />
      <polyline className="chart" strokeWidth={4} points={outline(line.map(([a, u]) => left(a, u)))} />
      <Hypercube />
      <Stairs tone="mustard" from={[221, 50, 110]} along="y" tread={16} width={32} rise={120} />
    </>
  );
}

/** The left wall of the top storey is a browser window. */
function BrowserWall() {
  const wall = leftWall(TOP);
  const box = (className: string, at: [number, number], size: [number, number]) => (
    <Panel wall={wall} className={className} at={at} size={size} />
  );
  return (
    <>
      {box("screen", [11, 72], [90, 98])}
      {box("coral face-right", [11, 156], [90, 14])}
      {[18, 26, 34].map((a) => (
        <Panel key={a} wall={wall} className="screen" at={[a, 161]} size={[4, 4]} />
      ))}
      {box("teal face-left", [18, 112], [40, 37])}
      {box("ink", [65, 142], [29, 6])}
      {box("faint", [65, 132], [29, 4])}
      {box("faint", [65, 124], [22, 4])}
      {box("coral face-left", [65, 112], [16, 7])}
      {box("mustard face-left", [18, 79], [21, 26])}
      {box("coral face-top", [45, 79], [21, 26])}
      {box("teal face-top", [73, 79], [21, 26])}
    </>
  );
}

function TopStorey({ rng }: { rng: Rng }) {
  const wall = rightWall(TOP);
  const mast = project([76, 76, 448]);
  const rows = Array.from({ length: 4 }, (_, row) => [0, 1, 2].map((col) => ({ row, col, lit: rng.int(0, 9) > 3 })));
  return (
    <>
      <Block tone="coral" {...TOP} />
      <BrowserWall />
      {rows.flat().map(({ row, col, lit }) => (
        <Arch
          key={`${row}-${col}`}
          wall={wall}
          className={`${lit ? "lit" : "pane"} ${row === 1 && col === 1 ? "blink" : ""}`}
          at={[15 + col * 30, 58 + row * 30]}
          size={[20, 22]}
        />
      ))}
      <Arch wall={wall} className="glow" at={[43, 0]} size={[26, 44]} />
      <Block tone="coral" x={22} y={22} z={416} w={124} d={124} h={9} />
      <Block tone="stone" x={50} y={50} z={425} w={56} d={56} h={22} />
      <path d={`M${mast.x} ${mast.y} v-40`} className="mast" strokeWidth={3} />
      <circle cx={mast.x} cy={mast.y - 42} r={12} className="beacon" />
      <circle cx={mast.x} cy={mast.y - 42} r={5} className="lamp" />
    </>
  );
}

export default function Art({ seed }: { seed: string }) {
  const rng = createRng(`gatehouse|${seed}`);
  const heights = Array.from({ length: 6 }, (_, i) => 18 + i * 13 + rng.range(0, 16));
  return (
    <svg viewBox="-300 -440 620 800" className="block w-full h-auto overflow-visible">
      <circle cx={-64} cy={-268} r={118} className="sky-disc" />
      <GroundStorey />
      <MiddleStorey rng={rng} />
      <TopStorey rng={rng} />
      {heights.map((height, i) => (
        <Bar key={i} index={i} height={height} />
      ))}
      <g className="visitor">
        <ellipse cx={4} cy={0} rx={10} ry={4.5} className="shade" />
        <path d="M-8 -1 Q0 4 8 -1 L4 -19 H-4Z" className="visitor-body" />
        <circle cy={-23} r={6.5} className="visitor-body" />
      </g>
      <Tree at={[rng.range(70, 90), 281, 110]} height={52} />
      <Tree at={[rng.range(112, 126), 284, 110]} height={38} />
      <Tree at={[262, 286, 110]} height={46} />
      <Tree at={[360, rng.range(70, 110), 0]} height={64} />
      <Tree at={[372, rng.range(150, 180), 0]} height={48} />
    </svg>
  );
}
