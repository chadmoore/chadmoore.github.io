/**
 * Blueprint artwork — a technical drawing that slowly draws itself.
 *
 * A seeded machine part: a body outline, a few bored holes with centre
 * marks, a centre line and dimension lines with figures. Each stroke
 * draws in turn, the finished drawing holds, fades and draws again.
 */
import { ACCENT, artRng, INK, MUTED, round, type ArtProps } from "./palette";

interface Stroke {
  d: string;
  color: string;
  width: number;
}

const W = 800;
const H = 300;

function body(rng: ReturnType<typeof artRng>) {
  const x = rng.range(150, 220);
  const y = rng.range(55, 80);
  const w = rng.range(380, 460);
  const h = rng.range(150, 180);
  const notch = rng.range(40, 80);
  const r = rng.range(10, 26);
  const d = [
    `M${round(x + r)} ${round(y)}`,
    `H${round(x + w - r)}`,
    `Q${round(x + w)} ${round(y)} ${round(x + w)} ${round(y + r)}`,
    `V${round(y + h - notch)}`,
    `H${round(x + w - notch)}`,
    `V${round(y + h)}`,
    `H${round(x + r)}`,
    `Q${round(x)} ${round(y + h)} ${round(x)} ${round(y + h - r)}`,
    `V${round(y + r)}`,
    `Q${round(x)} ${round(y)} ${round(x + r)} ${round(y)}Z`,
  ].join(" ");
  return { x, y, w, h, notch, d };
}

const circle = (cx: number, cy: number, r: number) =>
  `M${round(cx - r)} ${round(cy)} a${round(r)} ${round(r)} 0 1 0 ${round(2 * r)} 0 a${round(r)} ${round(r)} 0 1 0 ${round(-2 * r)} 0`;
const cross = (cx: number, cy: number, r: number) =>
  `M${round(cx - r)} ${round(cy)} H${round(cx + r)} M${round(cx)} ${round(cy - r)} V${round(cy + r)}`;

interface Drawing {
  strokes: Stroke[];
  centre: string;
  labels: { x: number; y: number; text: string; anchor: "start" | "middle" | "end" }[];
}

type Rng = ReturnType<typeof artRng>;

/** A plate with a notch and a row of bored holes. */
function plate(rng: Rng): Drawing {
  const b = body(rng);
  const strokes: Stroke[] = [{ d: b.d, color: INK, width: 2.4 }];
  const holes = rng.int(2, 4);
  for (let i = 0; i < holes; i++) {
    const cx = b.x + (b.w * (i + 1)) / (holes + 1);
    const cy = b.y + b.h * rng.range(0.35, 0.55);
    const r = rng.range(14, 30);
    strokes.push({ d: circle(cx, cy, r), color: INK, width: 2 });
    strokes.push({ d: cross(cx, cy, r + 8), color: MUTED, width: 1 });
  }
  const dimY = b.y + b.h + 30;
  const dimX = b.x - 34;
  strokes.push({ d: `M${round(b.x)} ${round(b.y + b.h + 8)} V${round(dimY + 8)} M${round(b.x + b.w)} ${round(b.y + b.h - b.notch + 8)} V${round(dimY + 8)} M${round(b.x)} ${round(dimY)} H${round(b.x + b.w)}`, color: ACCENT, width: 1.4 });
  strokes.push({ d: `M${round(b.x - 8)} ${round(b.y)} H${round(dimX - 8)} M${round(b.x - 8)} ${round(b.y + b.h)} H${round(dimX - 8)} M${round(dimX)} ${round(b.y)} V${round(b.y + b.h)}`, color: ACCENT, width: 1.4 });
  return {
    strokes,
    centre: `M${round(b.x - 40)} ${round(b.y + b.h / 2)} H${round(b.x + b.w + 40)}`,
    labels: [
      { x: b.x + b.w / 2, y: dimY - 6, text: String(Math.round(b.w / 4) * 2), anchor: "middle" },
      { x: dimX - 6, y: b.y + b.h / 2, text: String(Math.round(b.h / 4) * 2), anchor: "end" },
    ],
  };
}

/** A round flange: outer rim, centre bore and a bolt circle, seen face on beside its side view. */
function flange(rng: Rng): Drawing {
  const cx = rng.range(250, 330);
  const cy = 150;
  const R = rng.range(105, 125);
  const bore = R * rng.range(0.25, 0.38);
  const bolts = rng.pick([4, 5, 6, 8]);
  const pitch = (R + bore) / 2 + 6;
  const strokes: Stroke[] = [
    { d: circle(cx, cy, R), color: INK, width: 2.4 },
    { d: circle(cx, cy, bore), color: INK, width: 2 },
    { d: circle(cx, cy, pitch), color: MUTED, width: 1 },
  ];
  for (let i = 0; i < bolts; i++) {
    const a = (Math.PI * 2 * i) / bolts - Math.PI / 2;
    strokes.push({ d: circle(cx + pitch * Math.cos(a), cy + pitch * Math.sin(a), rng.range(7, 11)), color: INK, width: 1.8 });
  }
  const sx = cx + R + rng.range(90, 140);
  const t = rng.range(36, 60);
  strokes.push({ d: `M${round(sx)} ${round(cy - R)} h${round(t)} v${round(2 * R)} h${round(-t)} Z`, color: INK, width: 2.4 });
  strokes.push({ d: `M${round(sx + t)} ${round(cy - bore)} h${round(t * 0.9)} v${round(2 * bore)} h${round(-t * 0.9)}`, color: INK, width: 2 });
  strokes.push({ d: `M${round(cx - R)} ${round(cy + R + 24)} H${round(cx + R)} M${round(cx - R)} ${round(cy + R + 14)} v20 M${round(cx + R)} ${round(cy + R + 14)} v20`, color: ACCENT, width: 1.4 });
  return {
    strokes,
    centre: `${cross(cx, cy, R + 24)} M${round(sx - 20)} ${round(cy)} H${round(sx + t * 2 + 20)}`,
    labels: [{ x: cx, y: cy + R + 18, text: `Ø${Math.round(R * 2)}`, anchor: "middle" }],
  };
}

/** A stepped shaft in side view, with a keyway. */
function shaft(rng: Rng): Drawing {
  const cy = 150;
  const count = rng.int(3, 5);
  const rs = Array.from({ length: count }, () => rng.range(30, 95));
  const start = rng.range(110, 150);
  const total = rng.range(480, 580);
  const edges = Array.from({ length: count + 1 }, (_, i) => start + (total * i) / count);
  const end = edges[count];
  let d = `M${round(start)} ${round(cy - rs[0])}`;
  rs.forEach((_, i) => {
    d += ` H${round(edges[i + 1])}`;
    d += ` V${round(i + 1 < count ? cy - rs[i + 1] : cy + rs[i])}`;
  });
  for (let i = count - 1; i >= 0; i--) {
    d += ` H${round(edges[i])}`;
    if (i > 0) d += ` V${round(cy + rs[i - 1])}`;
  }
  d += " Z";
  const k = rng.int(0, count - 1);
  const kx = edges[k] + (edges[k + 1] - edges[k]) * 0.25;
  const kw = (edges[k + 1] - edges[k]) * 0.5;
  const dimY = cy + Math.max(...rs) + 30;
  return {
    strokes: [
      { d, color: INK, width: 2.4 },
      { d: `M${round(kx)} ${round(cy - rs[k] + 10)} h${round(kw)} v12 h${round(-kw)} Z`, color: INK, width: 1.6 },
      { d: `M${round(start)} ${round(dimY)} H${round(end)} M${round(start)} ${round(dimY - 10)} v20 M${round(end)} ${round(dimY - 10)} v20`, color: ACCENT, width: 1.4 },
    ],
    centre: `M${round(start - 30)} ${round(cy)} H${round(end + 30)}`,
    labels: [{ x: (start + end) / 2, y: dimY - 6, text: String(Math.round(total)), anchor: "middle" }],
  };
}

export default function BlueprintArt({ seed, className = "" }: ArtProps) {
  const rng = artRng(seed, "blueprint");
  const drawing = rng.pick([plate, flange, shaft])(rng);

  return (
    <div data-testid="hero-art" data-art="drawing" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full h-full" fill="none" strokeLinecap="round">
        <path d={drawing.centre} style={{ stroke: MUTED }} strokeWidth="1" strokeDasharray="18 5 3 5" className="art-bp-fade" />
        {drawing.strokes.map((s, i) => (
          <path
            key={i}
            d={s.d}
            pathLength={1}
            style={{ stroke: s.color, animationDelay: `${(i * 0.6).toFixed(1)}s` }}
            strokeWidth={s.width}
            className="art-bp-draw"
          />
        ))}
        <g className="art-bp-fade" fontFamily="var(--font-geist-mono), ui-monospace, monospace" fontSize="14" style={{ fill: ACCENT }}>
          {drawing.labels.map((l) => (
            <text key={l.text} x={round(l.x)} y={round(l.y)} textAnchor={l.anchor}>
              {l.text}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}
