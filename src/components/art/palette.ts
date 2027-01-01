/**
 * Shared bits for the per-style artworks.
 *
 * Every style draws its own artwork from its own algorithm, seeded by the
 * day's genome seed. Colours come from the theme's CSS variables so each
 * artwork follows the style's light and dark palettes. Motion is CSS in
 * globals.css (the "Artwork" section): it loops, it survives in frozen
 * archive pages, and it stops under prefers-reduced-motion.
 */
import type { CSSProperties } from "react";
import { createRng, type Rng } from "@/lib/genome/prng";

export const INK = "var(--color-foreground)";
export const ACCENT = "var(--color-accent)";
export const MUTED = "var(--color-muted)";
export const SURFACE = "var(--color-surface)";
export const PAPER = "var(--color-background)";
export const LINE = "var(--color-border)";

/** A tint of the accent mixed into the page colour (0..100). */
export const tint = (percent: number) => `color-mix(in oklab, var(--color-accent) ${percent}%, var(--color-background))`;

export interface ArtProps {
  /** The genome seed: the artwork changes with the day and the posts. */
  seed: string;
  className?: string;
}

/** Each artwork gets its own random stream, so two styles never share a drawing. */
export const artRng = (seed: string, kind: string): Rng => createRng(`art|${kind}|${seed}`);

/** Negative delays start each element part-way through its loop, so nothing moves in lockstep. */
export const delay = (seconds: number): CSSProperties => ({ animationDelay: `${-Math.abs(seconds).toFixed(2)}s` });

export const round = (n: number) => Math.round(n * 10) / 10;
