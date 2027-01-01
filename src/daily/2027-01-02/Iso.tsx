/**
 * Blocks in isometric view: x runs down to the right, y down to the left,
 * z up. Every solid shows three faces in three tones of one colour, and
 * windows and signs are drawn flat on a face with the same projection.
 */
export type Vec = readonly [x: number, y: number, z: number];
/** A place on a wall: along it from its left edge, and up from its foot. */
export type OnWall = (along: number, up: number) => Vec;
/** Coral, mustard and teal storeys; stone for paths, leaf for plants. */
export type Tone = "coral" | "mustard" | "teal" | "stone" | "leaf";

const round = (n: number) => Math.round(n * 10) / 10;

export const project = ([x, y, z]: Vec) => ({ x: round((x - y) * 0.866), y: round((x + y) / 2 - z) });

export function outline(points: readonly Vec[]): string {
  return points.map((p) => project(p)).map((p) => `${p.x},${p.y}`).join(" ");
}

export interface Solid {
  x: number;
  y: number;
  z: number;
  /** Size along x, along y, and up. */
  w: number;
  d: number;
  h: number;
}

/** The wall that faces down-left, and the one that faces down-right. */
export const leftWall = (b: Solid): OnWall => (along, up) => [b.x + along, b.y + b.d, b.z + up];
export const rightWall = (b: Solid): OnWall => (along, up) => [b.x + b.w, b.y + b.d - along, b.z + up];

export function Block({ tone, ...b }: Solid & { tone: Tone }) {
  const [x, y, z] = [b.x + b.w, b.y + b.d, b.z + b.h];
  return (
    <g className={tone}>
      <polygon className="face-top" points={outline([[b.x, b.y, z], [x, b.y, z], [x, y, z], [b.x, y, z]])} />
      <polygon className="face-left" points={outline([[b.x, y, z], [x, y, z], [x, y, b.z], [b.x, y, b.z]])} />
      <polygon className="face-right" points={outline([[x, y, z], [x, b.y, z], [x, b.y, b.z], [x, y, b.z]])} />
    </g>
  );
}

interface FlatProps {
  wall: OnWall;
  className: string;
}

/** A rectangle on a wall. */
export function Panel({ wall, className, at: [a, u], size: [w, h] }: FlatProps & { at: [number, number]; size: [number, number] }) {
  return <polygon className={className} points={outline([wall(a, u), wall(a + w, u), wall(a + w, u + h), wall(a, u + h)])} />;
}

const arc = (wall: OnWall, a: number, u: number, r: number, from: number, to: number, steps: number): Vec[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return wall(a + r * Math.cos(t), u + r * Math.sin(t));
  });

/** A round-headed opening standing at `at`. */
export function Arch({ wall, className, at: [a, u], size: [w, h] }: FlatProps & { at: [number, number]; size: [number, number] }) {
  const r = w / 2;
  return <polygon className={className} points={outline([wall(a + w, u), ...arc(wall, a + r, u + h - r, r, 0, 180, 12), wall(a, u)])} />;
}

/** A keyhole whose round part is centred on `at`. */
export function Keyhole({ wall, className, at: [a, u], r }: FlatProps & { at: [number, number]; r: number }) {
  const foot = u - r * 2.9;
  return (
    <polygon
      className={className}
      points={outline([...arc(wall, a, u, r, -58, 238, 22), wall(a - r * 0.95, foot), wall(a + r * 0.95, foot)])}
    />
  );
}
