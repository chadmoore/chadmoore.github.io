"use client";
/**
 * DriftLayer — mounts the live drift animation (src/lib/genome/driftAnimation.ts)
 * on a canvas over the hero art: the time-of-day colour drift plus, for
 * styles that declare motion "lines", the moving trace. data-drift-weight lets pages without React
 * (frozen archive pages) start the same animation at the same weight.
 */
import { useEffect, useRef } from "react";
import { startDrift } from "@/lib/genome/driftAnimation";

export { traceColor } from "@/lib/genome/driftAnimation";

interface Props {
  seed: string;
  accentHue: number;
  chroma: number;
  /** Multiplies line width, matching species that draw heavier art. */
  weight?: number;
  /** Draw the moving lines. False keeps only the time-of-day colour drift. */
  lines?: boolean;
}

export default function DriftLayer({ seed, accentHue, chroma, weight = 1, lines = true }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(
    () => startDrift(canvasRef.current, { seed, accentHue, chroma, weight }),
    [seed, accentHue, chroma, weight, lines],
  );

  if (!lines) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-drift-weight={weight}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
