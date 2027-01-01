/**
 * Split artwork — layered contour lines, like a topographic map.
 *
 * Nested, wobbling closed rings around two or three seeded peaks. Each
 * family of rings turns very slowly and breathes in and out, so the
 * terrain seems to shift under the panel.
 */
import { ACCENT, artRng, INK, round, type ArtProps } from "./palette";

const W = 600;
const H = 400;
const POINTS = 72;

function ring(cx: number, cy: number, r: number, harm: { k: number; a: number; p: number }[]) {
  const pts = Array.from({ length: POINTS }, (_, i) => {
    const t = (i / POINTS) * Math.PI * 2;
    const rr = r * (1 + harm.reduce((s, h) => s + h.a * Math.sin(h.k * t + h.p), 0));
    return `${round(cx + rr * Math.cos(t))},${round(cy + rr * Math.sin(t))}`;
  });
  return pts.join(" ");
}

export default function SplitArt({ seed, className = "" }: ArtProps) {
  const rng = artRng(seed, "split");
  const peaks = Array.from({ length: rng.int(2, 3) }, () => ({
    cx: rng.range(80, W - 80),
    cy: rng.range(80, H - 60),
    rMax: rng.range(150, 240),
    harm: [2, 3, 5].map((k) => ({ k, a: rng.range(0.03, 0.12), p: rng.range(0, Math.PI * 2) })),
  }));
  return (
    <div data-testid="hero-art" data-art="contours" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="w-full h-full" fill="none">
        {peaks.map((p, i) => (
          <g key={i} className={i % 2 ? "art-split-drift art-split-reverse" : "art-split-drift"} style={{ animationDelay: `${-i * 7}s` }}>
            {Array.from({ length: 8 }, (_, level) => (
              <polygon
                key={level}
                points={ring(p.cx, p.cy, (p.rMax * (level + 1)) / 8, p.harm)}
                style={{ stroke: level % 3 === 2 ? ACCENT : INK }}
                strokeWidth={level % 3 === 2 ? 1.6 : 1}
                opacity={level % 3 === 2 ? 0.9 : 0.35}
              />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
