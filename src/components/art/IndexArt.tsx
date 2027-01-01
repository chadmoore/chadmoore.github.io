/**
 * Index artwork — a plotted chart and a barcode, built from the seed.
 *
 * A small bar chart with a running-average line, gridlines and tick
 * figures, like a datasheet's figure, beside a barcode of the same
 * data. The bars breathe a little and a cursor line sweeps across the
 * plot, as if the data were live.
 */
import { ACCENT, artRng, delay, INK, LINE, MUTED, round, type ArtProps } from "./palette";

const W = 800;
const H = 200;
const PLOT_W = 560;
const LEFT = 40;
const BASE = 170;
const TOP = 20;

export default function IndexArt({ seed, className = "" }: ArtProps) {
  const rng = artRng(seed, "index");
  const n = rng.int(16, 24);
  const values: number[] = [];
  for (let i = 0, v = rng.range(0.3, 0.7); i < n; i++) {
    v = Math.max(0.08, Math.min(1, v + rng.range(-0.2, 0.22)));
    values.push(v);
  }
  const bw = PLOT_W / n;
  const avg = values.map((_, i) => {
    const win = values.slice(Math.max(0, i - 2), i + 1);
    return win.reduce((a, b) => a + b, 0) / win.length;
  });
  const y = (t: number) => BASE - t * (BASE - TOP);
  const line = avg.map((t, i) => `${i ? "L" : "M"}${round(LEFT + (i + 0.5) * bw)} ${round(y(t))}`).join(" ");
  const bars: { x: number; w: number }[] = [];
  let x = 640;
  while (x < 780) {
    const w = rng.pick([2, 2, 3, 4, 6]);
    bars.push({ x, w });
    x += w + rng.pick([2, 3, 4]);
  }
  return (
    <div data-testid="hero-art" data-art="plot" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full h-full">
        <g style={{ stroke: LINE }} strokeWidth="1">
          {[0.25, 0.5, 0.75, 1].map((t) => (
            <line key={t} x1={LEFT} x2={LEFT + PLOT_W} y1={y(t)} y2={y(t)} />
          ))}
        </g>
        <g fontFamily="var(--font-geist-mono), ui-monospace, monospace" fontSize="10" style={{ fill: MUTED }}>
          {[0, 50, 100].map((t) => (
            <text key={t} x={LEFT - 8} y={y(t / 100) + 3} textAnchor="end">
              {t}
            </text>
          ))}
        </g>
        {values.map((t, i) => (
          <rect
            key={i}
            className="art-index-bar"
            style={{ fill: INK, ...delay(i * 0.37) }}
            opacity="0.8"
            x={round(LEFT + i * bw + bw * 0.18)}
            width={round(bw * 0.64)}
            y={round(y(t))}
            height={round(BASE - y(t))}
          />
        ))}
        <path d={line} fill="none" style={{ stroke: ACCENT }} strokeWidth="2.5" strokeLinejoin="round" />
        <line x1={LEFT} x2={LEFT + PLOT_W} y1={BASE} y2={BASE} style={{ stroke: INK }} strokeWidth="1.5" />
        <line className="art-index-cursor" x1={LEFT} x2={LEFT} y1={TOP - 6} y2={BASE} style={{ stroke: ACCENT }} strokeWidth="1.5" />
        {bars.map((b) => (
          <rect key={b.x} x={b.x} y={TOP} width={b.w} height={BASE - TOP} style={{ fill: INK }} />
        ))}
      </svg>
    </div>
  );
}
