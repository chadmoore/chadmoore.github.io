/**
 * Poster artwork — huge overlapping cut-paper shapes.
 *
 * Three or four giant flat shapes (a disc, a triangle, an arch, a slab)
 * in tints of the accent, overlapping like screen-printed layers and
 * bleeding off the edges, weighted to the top right so the name at the
 * bottom left stays clear. Each sways very slowly on its own axis.
 */
import type { ReactElement } from "react";
import { artRng, delay, tint, type ArtProps } from "./palette";

const W = 1200;
const H = 800;

export default function PosterArt({ seed, className = "" }: ArtProps) {
  const rng = artRng(seed, "poster");
  const fills = [tint(55), tint(30), tint(18), "var(--color-accent)"];
  const order = ["disc", "triangle", "arch", "slab"].sort(() => rng.next() - 0.5);
  const shapes: ReactElement[] = order.slice(0, rng.int(3, 4)).map((kind, i) => {
    const cx = rng.range(W * 0.55, W * 1.0);
    const cy = rng.range(-H * 0.05, H * 0.55);
    const size = rng.range(380, 620);
    const common = { style: { fill: fills[i % fills.length], ...delay(rng.range(0, 40)) }, className: "art-poster-sway" };
    if (kind === "disc") return <circle key={kind} {...common} cx={cx} cy={cy} r={size / 2} />;
    if (kind === "triangle") return <polygon key={kind} {...common} points={`${cx - size / 2},${cy + size / 2} ${cx + size / 2},${cy + size / 2} ${cx},${cy - size / 2}`} />;
    if (kind === "arch")
      return <path key={kind} {...common} d={`M${cx - size / 2} ${cy + size} V${cy} A${size / 2} ${size / 2} 0 0 1 ${cx + size / 2} ${cy} V${cy + size} Z`} />;
    return <rect key={kind} {...common} x={cx - size * 0.6} y={cy - size * 0.18} width={size * 1.2} height={size * 0.36} />;
  });
  return (
    <div data-testid="hero-art" data-art="cutouts" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMin slice" className="w-full h-full">
        {shapes}
      </svg>
    </div>
  );
}
