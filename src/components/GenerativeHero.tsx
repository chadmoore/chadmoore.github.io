/**
 * GenerativeHero — the homepage's seeded flow-field artwork.
 *
 * A server component: the lines are computed at build time from the
 * genome seed and shipped as plain SVG. Strokes use currentColor, so the
 * art picks up the genome's accent (and the live --drift) from CSS.
 * Decorative only, hence aria-hidden.
 */
import { flowField } from "@/lib/genome/art";

interface Props {
  seed: string;
  lines?: number;
  className?: string;
  /** Multiplies stroke width (poster-style species draw heavier lines). */
  weight?: number;
}

const WIDTH = 1200;
const HEIGHT = 600;

export default function GenerativeHero({ seed, lines = 36, className = "", weight = 1 }: Props) {
  const paths = flowField(seed, { width: WIDTH, height: HEIGHT, lines });
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      className={`text-accent ${className}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      {paths.map((d, i) => (
        <path key={d} d={d} strokeWidth={(i % 7 === 0 ? 2 : 1) * weight} strokeOpacity={i % 5 === 0 ? 0.55 : 0.22} />
      ))}
    </svg>
  );
}
