/**
 * Bento artwork — a box of small Truchet tiles.
 *
 * Each tile holds two quarter arcs; seeded orientations join them into
 * winding paths across the box. Every few seconds one tile turns a
 * quarter, re-routing the paths around it. A few tiles hold a solid dot.
 */
import { ACCENT, artRng, delay, INK, type ArtProps } from "./palette";

const COLS = 8;
const ROWS = 5;
const S = 50;

export default function BentoArt({ seed, className = "" }: ArtProps) {
  const rng = artRng(seed, "bento");
  const tiles = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const flip = rng.next() < 0.5;
      const turning = rng.next() < 0.22;
      const dot = rng.next() < 0.1;
      const x = c * S;
      const y = r * S;
      const h = S / 2;
      const arcs = flip
        ? `M${x + h} ${y} A${h} ${h} 0 0 0 ${x} ${y + h} M${x + S} ${y + h} A${h} ${h} 0 0 0 ${x + h} ${y + S}`
        : `M${x + h} ${y} A${h} ${h} 0 0 1 ${x + S} ${y + h} M${x} ${y + h} A${h} ${h} 0 0 1 ${x + h} ${y + S}`;
      tiles.push(
        <g key={`${r}-${c}`} className={turning ? "art-bento-turn" : undefined} style={turning ? delay(rng.range(0, 24)) : undefined}>
          <rect x={x} y={y} width={S} height={S} fill="transparent" />
          <path d={arcs} style={{ stroke: ACCENT }} strokeWidth="7" fill="none" strokeLinecap="round" />
          {dot && <circle cx={x + h} cy={y + h} r={6} style={{ fill: INK }} />}
        </g>,
      );
    }
  }
  return (
    <div data-testid="hero-art" data-art="truchet" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <svg viewBox={`0 0 ${COLS * S} ${ROWS * S}`} preserveAspectRatio="xMidYMid meet" className="w-full h-full">
        {tiles}
      </svg>
    </div>
  );
}
