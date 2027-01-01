/**
 * Swiss artwork — large geometric shapes turning on a grid.
 *
 * A 4×4 grid carries a few big primitives (a full circle, half and
 * quarter discs, a square, a bar), placed and coloured from the seed.
 * The half and quarter discs make a quarter turn every few seconds,
 * each on its own beat, like a kinetic poster.
 */
import type { ReactElement } from "react";
import { ACCENT, artRng, delay, INK, tint, type ArtProps } from "./palette";

const CELL = 100;
type Shape = "circle" | "half" | "quarter" | "square" | "bar";

function shapeAt(kind: Shape, x: number, y: number, size: number, fill: string, key: number, turning: boolean): ReactElement {
  const s = size * CELL;
  const common = { style: { fill, ...(turning ? delay(key * 5.3) : {}) }, className: turning ? "art-swiss-turn" : undefined };
  switch (kind) {
    case "circle":
      return <circle key={key} {...common} cx={x + s / 2} cy={y + s / 2} r={s / 2} />;
    case "half":
      return <path key={key} {...common} d={`M${x} ${y + s / 2} A${s / 2} ${s / 2} 0 0 0 ${x + s} ${y + s / 2} Z`} />;
    case "quarter":
      return <path key={key} {...common} d={`M${x} ${y} H${x + s} A${s} ${s} 0 0 1 ${x} ${y + s} Z`} />;
    case "square":
      return <rect key={key} {...common} x={x} y={y} width={s} height={s} />;
    default:
      return <rect key={key} {...common} x={x} y={y + s * 0.4} width={s * 2} height={s * 0.2} />;
  }
}

export default function SwissArt({ seed, className = "" }: ArtProps) {
  const rng = artRng(seed, "swiss");
  const fills = [ACCENT, INK, tint(35)];
  const plan: { kind: Shape; size: number }[] = [
    { kind: "circle", size: 2 },
    { kind: rng.pick(["half", "quarter"] as const), size: 2 },
    { kind: "quarter", size: 1 },
    { kind: rng.pick(["square", "half"] as const), size: 1 },
    { kind: "bar", size: 1 },
  ];
  const spots = [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ].sort(() => rng.next() - 0.5);
  const shapes = plan.map((p, i) => {
    const [cx, cy] = p.size === 2 ? spots[i % spots.length] : [rng.int(0, 3), rng.int(0, 3)];
    const x = Math.min(cx, 4 - (p.kind === "bar" ? 2 : p.size)) * CELL;
    const y = Math.min(cy, 4 - p.size) * CELL;
    const turning = p.kind === "half" || p.kind === "quarter";
    return shapeAt(p.kind, x, y, p.size, fills[(i + rng.int(0, 2)) % fills.length], i, turning);
  });

  return (
    <div data-testid="hero-art" data-art="shapes" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <svg viewBox="0 0 400 400" className="w-full h-full">
        <g style={{ stroke: "var(--color-border)" }} strokeWidth="1">
          {[100, 200, 300].map((v) => (
            <g key={v}>
              <line x1={v} y1="0" x2={v} y2="400" />
              <line x1="0" y1={v} x2="400" y2={v} />
            </g>
          ))}
        </g>
        {shapes}
      </svg>
    </div>
  );
}
