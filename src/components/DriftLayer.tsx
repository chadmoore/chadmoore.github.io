"use client";
/**
 * DriftLayer — the live, client-side part of the evolving design.
 *
 * Two jobs:
 *  1. Sets --drift on <html> from the visitor's local time of day, so the
 *     whole palette (derived in globals.css) shifts hue through the day.
 *  2. Animates a living particle trace over the hero art: particles follow
 *     a flow field seeded by the genome and today's date, leaving trails
 *     that slowly fade, and respawn when they leave or age out, so the
 *     motion keeps going for as long as the art is on screen.
 *
 * Performance guardrails: starts when the browser is idle, caps device
 * pixel ratio at 2, draws at most ~30 frames a second, and pauses
 * offscreen or in a hidden tab. Visitors who prefer reduced motion get
 * the colour drift only.
 */
import { useEffect, useRef } from "react";
import { createAngleField } from "@/lib/genome/art";
import { createRng } from "@/lib/genome/prng";
import { driftDegrees, driftSeed, particleExpired, type DriftParticle } from "@/lib/genome/drift";

interface Props {
  seed: string;
  accentHue: number;
  chroma: number;
  /** Multiplies line width, matching species that draw heavier art. */
  weight?: number;
}

const PARTICLES = 90;
/** Minimum milliseconds between drawn frames (~30 fps). */
const FRAME_MS = 33;
/** How much of the old trail fades each frame (0..1). */
const TRAIL_FADE = 0.035;
const SPEED = 1.6;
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

function animate(canvas: HTMLCanvasElement, seed: string, color: string, weight: number): () => void {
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
    life: rng.int(90, 260),
  });
  const particles = Array.from({ length: PARTICLES }, () => ({ ...spawn(), age: rng.int(0, 200) }));

  let frame = 0;
  let visible = true;
  let last = 0;

  const step = (p: DriftParticle, scale: number) => {
    const angle = field(p.x * scale, p.y * scale);
    const nx = p.x + Math.cos(angle) * SPEED;
    const ny = p.y + Math.sin(angle) * SPEED;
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
    ctx.globalAlpha = TRAIL_FADE;
    ctx.fillRect(0, 0, width(), height());
    ctx.globalCompositeOperation = "source-over";
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (!visible || document.hidden || now - last < FRAME_MS) return;
    last = now;
    fadeTrails();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6 * weight;
    ctx.globalAlpha = 0.85;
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
  };
}

export default function DriftLayer({ seed, accentHue, chroma, weight = 1 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const now = new Date();
    const drift = driftDegrees(now);
    document.documentElement.style.setProperty("--drift", String(drift));

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return;
    let cleanup: () => void = () => undefined;
    let cancelled = false;
    whenIdle(() => {
      const canvas = canvasRef.current;
      if (cancelled || !canvas) return;
      const color = traceColor(accentHue, chroma, drift, isDarkScheme());
      cleanup = animate(canvas, driftSeed(seed, now), color, weight);
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [seed, accentHue, chroma, weight]);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />;
}
