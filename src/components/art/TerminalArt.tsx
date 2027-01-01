/**
 * Terminal artwork — a screenful of characters that keeps changing.
 *
 * A seeded grid of code-ish glyphs, drawn as four frames. Each frame
 * changes about a quarter of the cells, and CSS flips between frames,
 * so characters keep rewriting themselves in place. A couple of rows
 * are picked out in the accent colour, like highlighted output.
 */
import { ACCENT, artRng, delay, MUTED, type ArtProps } from "./palette";

const GLYPHS = "01<>/\\{}[]()#*+=-_.:;|~^$%&".split("");
const COLS = 18;
const ROWS = 22;
const FRAMES = 4;
const FRAME_SECONDS = 1.4;

export default function TerminalArt({ seed, className = "" }: ArtProps) {
  const rng = artRng(seed, "terminal");
  const blank = rng.range(0.25, 0.45);
  const cell = () => (rng.next() < blank ? " " : rng.pick(GLYPHS));
  const first = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, cell));
  const frames = [first];
  for (let f = 1; f < FRAMES; f++) {
    frames.push(frames[f - 1].map((row) => row.map((c) => (rng.next() < 0.25 ? cell() : c))));
  }
  const accentRows = new Set([rng.int(0, ROWS - 1), rng.int(0, ROWS - 1)]);

  return (
    <div data-testid="hero-art" data-art="glyphs" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <svg viewBox="0 0 360 440" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        {frames.map((grid, f) => (
          <g
            key={f}
            className="art-term-frame"
            style={delay((FRAMES - f) % FRAMES * FRAME_SECONDS)}
            fontFamily="var(--font-geist-mono), ui-monospace, monospace"
            fontSize="16"
          >
            {grid.map((row, r) => (
              <text
                key={r}
                x="8"
                y={20 + r * 19.6}
                style={{ fill: accentRows.has(r) ? ACCENT : MUTED, whiteSpace: "pre" }}
                letterSpacing="9.6"
                opacity={accentRows.has(r) ? 0.95 : 0.55}
              >
                {row.join("")}
              </text>
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
