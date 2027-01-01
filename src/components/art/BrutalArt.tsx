/**
 * Neo-brutal artwork — chunky outlined shapes that jump in steps.
 *
 * A handful of sticker-like shapes (a star, a blob, a zigzag, a plus, a
 * pill), each with a heavy outline and a hard offset shadow. They hop
 * between three positions in sharp steps rather than gliding, like a
 * stop-motion board.
 */
import type { CSSProperties, ReactElement } from "react";
import { ACCENT, artRng, delay, INK, PAPER, SURFACE, type ArtProps } from "./palette";

const W = 400;
const H = 260;

function star(cx: number, cy: number, r: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.48 : r;
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}

function shape(kind: string, cx: number, cy: number, r: number): ReactElement {
  switch (kind) {
    case "star":
      return <polygon points={star(cx, cy, r)} />;
    case "blob":
      return <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.8} />;
    case "zigzag":
      return <polyline points={`${cx - r},${cy + r / 3} ${cx - r / 3},${cy - r / 3} ${cx + r / 3},${cy + r / 3} ${cx + r},${cy - r / 3}`} fill="none" />;
    case "plus":
      return <path d={`M${cx - r / 3} ${cy - r} h${(r * 2) / 3} v${(r * 2) / 3} h${(r * 2) / 3} v${(r * 2) / 3} h${(-r * 2) / 3} v${(r * 2) / 3} h${(-r * 2) / 3} v${(-r * 2) / 3} h${(-r * 2) / 3} v${(-r * 2) / 3} h${(r * 2) / 3}Z`} />;
    default:
      return <rect x={cx - r} y={cy - r / 2.4} width={r * 2} height={r / 1.2} rx={r / 2.4} />;
  }
}

export default function BrutalArt({ seed, className = "" }: ArtProps) {
  const rng = artRng(seed, "brutal");
  const kinds = ["star", "blob", "zigzag", "plus", "pill"].sort(() => rng.next() - 0.5).slice(0, 4);
  const fills = [ACCENT, SURFACE, PAPER, ACCENT];
  const items = kinds.map((kind, i) => {
    const cx = ((i % 2) + 0.5) * (W / 2) + rng.range(-40, 40);
    const cy = (Math.floor(i / 2) + 0.5) * (H / 2) + rng.range(-20, 20);
    const r = rng.range(32, 48);
    const hop = (n: number) => `${rng.int(-n, n)}px`;
    const style = {
      "--hop-x1": hop(30),
      "--hop-y1": hop(18),
      "--hop-r1": `${rng.int(-20, 20)}deg`,
      "--hop-x2": hop(30),
      "--hop-y2": hop(18),
      "--hop-r2": `${rng.int(-20, 20)}deg`,
      ...delay(i * 1.5),
    } as CSSProperties;
    return (
      <g key={kind} className="art-brutal-hop" style={style}>
        <g transform="translate(7 7)" style={{ fill: INK, stroke: INK }} strokeWidth="6" strokeLinejoin="round">
          {shape(kind, cx, cy, r)}
        </g>
        <g style={{ fill: kind === "zigzag" ? "none" : fills[i], stroke: INK }} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
          {shape(kind, cx, cy, r)}
        </g>
      </g>
    );
  });
  return (
    <div data-testid="hero-art" data-art="stickers" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full h-full">
        {items}
      </svg>
    </div>
  );
}
