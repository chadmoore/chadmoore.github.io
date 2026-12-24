/**
 * Drift animation — the browser side of the live, evolving design.
 *
 * Plain DOM code with no React, so the same animation runs in the
 * <DriftLayer /> component and in pages that ship without the app's
 * JavaScript (frozen archive pages, tuning previews).
 *
 * startDrift() does two things:
 *  1. Sets --drift on <html> from the visitor's local time of day, so the
 *     whole palette (derived in globals.css) shifts hue through the day.
 *  2. Animates a particle trace over the hero art: particles follow a
 *     flow field seeded by the genome and today's date, leaving trails
 *     that fade, and respawn when they leave or age out.
 *
 * Guardrails: starts when the browser is idle, caps device pixel ratio
 * at 2, draws at most ~30 frames a second, pauses offscreen or in a
 * hidden tab. Visitors who prefer reduced motion get the colour drift only.
 */
import { createAngleField } from "./art";
import { createRng } from "./prng";
import { driftDegrees, driftSeed, particleExpired, type DriftParticle } from "./drift";

/** How strong and busy the trace is. */
export interface DriftTuning {
  /** How many lines move at once on a 1200×700 canvas; scaled to the canvas's area. */
  particles: number;
  /** Pixels a particle moves per frame. */
  speed: number;
  /** Line width in CSS pixels, before the species weight. */
  lineWidth: number;
  /** Opacity of each new stroke (0..1). */
  alpha: number;
  /** How much of the old trail fades each frame (0..1); higher = shorter trails. */
  fade: number;
  /** Frames a line lives, as [shortest, longest]; it fades in and out over that time. */
  lifespan: [number, number];
}

/**
 * The tuning the site ships with: subtle but always in motion. A few long,
 * soft lines drift slowly, each fading in and out, and their trails linger.
 */
export const DEFAULT_TUNING: DriftTuning = {
  particles: 26,
  speed: 0.5,
  lineWidth: 1,
  alpha: 0.28,
  fade: 0.006,
  lifespan: [240, 600],
};

/** The canvas area DriftTuning.particles is set for. */
const REFERENCE_AREA = 1200 * 700;
/** Fewest lines on any canvas, so tiny art panels still move. */
const MIN_PARTICLES = 4;

/** Lines for a canvas, scaled by area so every style feels equally calm. */
export function particleCount(tuning: DriftTuning, width: number, height: number): number {
  return Math.max(MIN_PARTICLES, Math.round((tuning.particles * width * height) / REFERENCE_AREA));
}

/** Line width; heavier styles draw thicker, by the square root of their weight. */
export function strokeWidth(tuning: DriftTuning, weight: number): number {
  return tuning.lineWidth * Math.sqrt(weight);
}

/** Opacity over a line's life: eases in from nothing and back out, so lines never pop. */
export function strokeAlpha(tuning: DriftTuning, age: number, life: number): number {
  return tuning.alpha * Math.sin(Math.PI * Math.min(age / life, 1));
}

export interface DriftOptions {
  seed: string;
  accentHue: number;
  chroma: number;
  /** Multiplies line width, matching species that draw heavier art. */
  weight?: number;
  tuning?: DriftTuning;
  /** Skip waiting for idle time (previews restart on every change). */
  immediate?: boolean;
}

/** Minimum milliseconds between drawn frames (~30 fps). */
const FRAME_MS = 33;
/** The field was tuned on a 1200px-wide canvas; scale positions to match. */
const FIELD_WIDTH = 1200;

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function whenIdle(callback: () => void): void {
  if ("requestIdleCallback" in window) window.requestIdleCallback(callback, { timeout: 2000 });
  else setTimeout(callback, 300);
}

function sizeCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/** True when the page is drawn dark (forced by the species or by the OS). */
function isDarkScheme(): boolean {
  const forced = document.documentElement.dataset.scheme;
  if (forced === "dark" || forced === "light") return forced === "dark";
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Trace colour: brighter on dark pages, deeper on light ones, so it reads on both. */
export function traceColor(accentHue: number, chroma: number, drift: number, dark: boolean): string {
  const lightness = dark ? 0.8 : 0.5;
  return `oklch(${lightness} ${Math.min(chroma + 0.03, 0.25).toFixed(3)} ${accentHue + drift})`;
}

/** Runs the particle animation on a canvas; returns a cleanup function. */
function animate(canvas: HTMLCanvasElement, seed: string, color: string, weight: number, tuning: DriftTuning): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => undefined;
  sizeCanvas(canvas, ctx);

  const rng = createRng(seed);
  const field = createAngleField(seed);
  const width = () => canvas.clientWidth;
  const height = () => canvas.clientHeight;
  const spawn = (): DriftParticle => ({
    x: rng.range(0, width()),
    y: rng.range(0, height()),
    age: 0,
    life: rng.int(tuning.lifespan[0], tuning.lifespan[1]),
  });
  const particles = Array.from({ length: particleCount(tuning, width(), height()) }, () => {
    const p = spawn();
    return { ...p, age: rng.int(0, p.life) };
  });

  let frame = 0;
  let visible = true;
  let last = 0;

  const step = (p: DriftParticle, scale: number) => {
    const angle = field(p.x * scale, p.y * scale);
    const nx = p.x + Math.cos(angle) * tuning.speed;
    const ny = p.y + Math.sin(angle) * tuning.speed;
    ctx.globalAlpha = strokeAlpha(tuning, p.age, p.life);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    Object.assign(p, { x: nx, y: ny, age: p.age + 1 });
    if (particleExpired(p, width(), height())) Object.assign(p, spawn());
  };

  /** Fades what's already drawn toward transparent, leaving soft trails. */
  const fadeTrails = () => {
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = tuning.fade;
    ctx.fillRect(0, 0, width(), height());
    ctx.globalCompositeOperation = "source-over";
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (!visible || document.hidden || now - last < FRAME_MS) return;
    last = now;
    fadeTrails();
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth(tuning, weight);
    ctx.lineCap = "round";
    const scale = FIELD_WIDTH / Math.max(width(), 1);
    particles.forEach((p) => step(p, scale));
  };

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  observer.observe(canvas);
  frame = requestAnimationFrame(tick);

  const resize = new ResizeObserver(() => sizeCanvas(canvas, ctx));
  resize.observe(canvas);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    resize.disconnect();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
}

/** Starts the colour drift and, where motion is welcome, the trace. Returns cleanup. */
export function startDrift(canvas: HTMLCanvasElement | null, options: DriftOptions): () => void {
  const { seed, accentHue, chroma, weight = 1, tuning = DEFAULT_TUNING, immediate = false } = options;
  const now = new Date();
  const drift = driftDegrees(now);
  document.documentElement.style.setProperty("--drift", String(drift));

  const unsupported = typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined";
  if (!canvas || prefersReducedMotion() || unsupported) return () => undefined;

  let cleanup: () => void = () => undefined;
  let cancelled = false;
  const begin = () => {
    if (cancelled) return;
    cleanup = animate(canvas, driftSeed(seed, now), traceColor(accentHue, chroma, drift, isDarkScheme()), weight, tuning);
  };
  if (immediate) begin();
  else whenIdle(begin);
  return () => {
    cancelled = true;
    cleanup();
  };
}
