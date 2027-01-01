/**
 * Editorial artwork — a halftone plate, like a printed photograph.
 *
 * Dots on a fine grid grow and shrink with a seeded "image" (soft blobs,
 * a directional light and a ripple). A soft band of the accent colour
 * slowly passes across the plate, like a second ink in a duotone print
 * catching the light.
 */
import { hashString } from "@/lib/genome/prng";
import { ACCENT, artRng, INK, type ArtProps } from "./palette";

const COLS = 24;
const ROWS = 30;
const STEP = 400 / COLS;
const MAX_R = STEP * 0.48;

type Field = (u: number, v: number) => number;

function makeField(rng: ReturnType<typeof artRng>): Field {
  const blobs = Array.from({ length: rng.int(1, 4) }, () => ({
    x: rng.range(0.1, 0.9),
    y: rng.range(0.1, 0.9),
    s: rng.range(0.08, 0.3),
    w: rng.range(0.5, 1.1),
  }));
  const invert = rng.next() < 0.35;
  const angle = rng.range(0, Math.PI * 2);
  const rippleAngle = rng.range(0, Math.PI * 2);
  const freq = rng.range(4, 12);
  const rippleAmp = rng.range(0, 0.14);
  return (u, v) => {
    const blob = blobs.reduce((sum, b) => sum + b.w * Math.exp(-((u - b.x) ** 2 + (v - b.y) ** 2) / (2 * b.s * b.s)), 0);
    const light = 0.5 + 0.5 * Math.cos(angle) * (u - 0.5) + 0.5 * Math.sin(angle) * (v - 0.5);
    const ripple = rippleAmp * Math.sin(freq * (Math.cos(rippleAngle) * u + Math.sin(rippleAngle) * v) * Math.PI);
    const value = blob * 0.85 + light * 0.2 + ripple;
    return Math.max(0, Math.min(1, invert ? 1.05 - value : value));
  };
}

function Plate({ field, className, color = INK, mask }: { field: Field; className?: string; color?: string; mask?: string }) {
  const dots = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const radius = MAX_R * field(c / (COLS - 1), r / (ROWS - 1));
      if (radius > 0.6) dots.push(<circle key={`${r}-${c}`} cx={(c + 0.5) * STEP} cy={(r + 0.5) * STEP} r={Math.round(radius * 10) / 10} />);
    }
  }
  return (
    <g className={className} style={{ fill: color }} mask={mask}>
      {dots}
    </g>
  );
}

export default function EditorialArt({ seed, className = "" }: ArtProps) {
  const rng = artRng(seed, "editorial");
  const field = makeField(rng);
  const id = `ed-sheen-${hashString(seed).toString(36)}`;
  return (
    <div data-testid="hero-art" data-art="halftone" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        <defs>
          <linearGradient id={`${id}-g`} x1="0" x2="1" y1="0" y2="0.35">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="500">
            <rect className="art-ed-sheen" x="-260" y="-60" width="260" height="620" fill={`url(#${id}-g)`} />
          </mask>
        </defs>
        <Plate field={field} />
        <Plate field={field} color={ACCENT} mask={`url(#${id})`} />
      </svg>
    </div>
  );
}
