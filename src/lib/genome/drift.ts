/**
 * Live drift — the slow, continuous part of the evolution.
 *
 * The build-time genome sets the day's palette; drift nudges the hue
 * through the visitor's local day: cooler around midnight, warmer at
 * noon. It is a single CSS variable, so the cost is one style write.
 */

/** Maximum hue swing either side of the genome's hue, in degrees. */
export const MAX_DRIFT_DEGREES = 14;

/** Hue offset for a moment in the visitor's local day. */
export function driftDegrees(date: Date): number {
  const hours = date.getHours() + date.getMinutes() / 60;
  const phase = (hours / 24) * Math.PI * 2 - Math.PI / 2;
  return Number((Math.sin(phase) * MAX_DRIFT_DEGREES).toFixed(1));
}

/** Seed for the hero particles: the genome plus the visitor's local date. */
export function driftSeed(genomeSeed: string, date: Date): string {
  const local = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  return `${genomeSeed}|${local}`;
}

/** A particle in the live flow-field trace. */
export interface DriftParticle {
  x: number;
  y: number;
  /** Frames lived so far. */
  age: number;
  /** Frames this particle lives before it respawns somewhere new. */
  life: number;
}

/**
 * True when a particle should respawn: it left the canvas or outlived its
 * lifespan. Respawning on a lifespan keeps particles from piling up in the
 * field's sinks, so the motion keeps covering the whole artwork.
 */
export function particleExpired(p: DriftParticle, width: number, height: number): boolean {
  return p.age >= p.life || p.x < 0 || p.y < 0 || p.x > width || p.y > height;
}
