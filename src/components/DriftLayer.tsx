"use client";
/**
 * DriftLayer — the live, client-side part of the evolving design.
 *
 * Two jobs:
 *  1. Sets --drift on <html> from the visitor's local time of day, so the
 *     whole palette (derived in globals.css) shifts hue through the day.
 *  2. Paints a short-lived particle trace over the hero: particles follow
 *     a flow field seeded by the genome and today's date, then the
 *     animation stops and leaves the drawing in place.
 *
 * Performance guardrails: starts when the browser is idle, caps device
 * pixel ratio at 2, pauses offscreen or in a hidden tab, and stops after
 * RUN_MS. Visitors who prefer reduced motion get the colour drift only.
 */
import { useEffect, useRef } from "react";
import { createAngleField } from "@/lib/genome/art";
import { createRng } from "@/lib/genome/prng";
import { driftDegrees, driftSeed } from "@/lib/genome/drift";

interface Props {
  seed: string;
  accentHue: number;
  chroma: number;
}

interface Particle {
  x: number;
  y: number;
}

const PARTICLES = 70;
const RUN_MS = 20_000;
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

/** Runs the particle animation; returns a cleanup function. */
function animate(canvas: HTMLCanvasElement, seed: string, color: string): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => undefined;
  sizeCanvas(canvas, ctx);

  const rng = createRng(seed);
  const field = createAngleField(seed);
  const width = () => canvas.clientWidth;
  const height = () => canvas.clientHeight;
  const spawn = (): Particle => ({ x: rng.range(0, width()), y: rng.range(0, height()) });
  const particles = Array.from({ length: PARTICLES }, spawn);

  let frame = 0;
  let visible = true;
  const started = performance.now();

  const step = (p: Particle, scale: number) => {
    const angle = field(p.x * scale, p.y * scale);
    const nx = p.x + Math.cos(angle) * 1.2;
    const ny = p.y + Math.sin(angle) * 1.2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    const outside = nx < 0 || ny < 0 || nx > width() || ny > height();
    Object.assign(p, outside ? spawn() : { x: nx, y: ny });
  };

  const tick = (now: number) => {
    if (now - started > RUN_MS) return;
    frame = requestAnimationFrame(tick);
    if (!visible || document.hidden) return;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.18;
    const scale = FIELD_WIDTH / Math.max(width(), 1);
    particles.forEach((p) => step(p, scale));
  };

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  observer.observe(canvas);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
  };
}

export default function DriftLayer({ seed, accentHue, chroma }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const now = new Date();
    const drift = driftDegrees(now);
    document.documentElement.style.setProperty("--drift", String(drift));

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    let cleanup: () => void = () => undefined;
    let cancelled = false;
    whenIdle(() => {
      const canvas = canvasRef.current;
      if (cancelled || !canvas) return;
      const color = `oklch(0.66 ${chroma} ${accentHue + drift})`;
      cleanup = animate(canvas, driftSeed(seed, now), color);
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [seed, accentHue, chroma]);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />;
}
