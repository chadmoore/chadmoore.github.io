/**
 * Line Map artwork: a schematic transit network drawn from the seed.
 *
 * Three service lines enter from the edges, pass through one interchange
 * and leave through the bottom edge exactly where the page's skill
 * strips begin. Every bend is 45 degrees. A faint network of planned
 * lines fills the rest. Trains are a moving dash inside each line, done
 * in style.css.
 */
import { createRng, type Rng } from "@/components/daily/kit";

interface Point {
  x: number;
  y: number;
  /** How far from this corner its chamfer starts, if not the line's usual. */
  cut?: number;
}

interface Service {
  /** Corner points; bends are cut at 45 degrees when drawn. */
  points: Point[];
  stations: Point[];
  labels: string[];
}

interface Network {
  services: Service[];
  planned: Point[][];
  interchange: Point;
}

/** Stops named after what the skill cards talk about. */
const STOPS = [
  ["React", "Next.js", "TypeScript"],
  ["Qlik Sense", "Hypercubes", "Data viz"],
  ["OAuth", "SAML", "OIDC"],
];
const GAP = 16;
const LINE_WIDTH = 12;

const at = (x: number, y: number): Point => ({ x, y });

/** An SVG path through corner points, each corner cut by a 45-degree chamfer. */
function chamfered(points: Point[], cut: number): string {
  const parts = [`M${points[0].x} ${points[0].y}`];
  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i];
    const toward = (p: Point) => {
      const length = Math.hypot(p.x - corner.x, p.y - corner.y) || 1;
      const t = Math.min(corner.cut ?? cut, length / 2) / length;
      return `${Math.round(corner.x + (p.x - corner.x) * t)} ${Math.round(corner.y + (p.y - corner.y) * t)}`;
    };
    parts.push(`L${toward(points[i - 1])}`, `L${toward(points[i + 1])}`);
  }
  const last = points[points.length - 1];
  return `${parts.join(" ")} L${last.x} ${last.y}`;
}

/** `count` stops spread along a straight stretch, clear of its ends. */
function stopsAlong(from: Point, to: Point, count: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 1) / (count + 1);
    return at(Math.round(from.x + (to.x - from.x) * t), Math.round(from.y + (to.y - from.y) * t));
  });
}

/** Whether a point lies under one of the lines; every corner is square before its chamfer. */
function isCovered({ x, y }: Point, services: Service[]): boolean {
  const near = (n: number, a: number, b: number) => n > Math.min(a, b) - 18 && n < Math.max(a, b) + 18;
  return services.some(({ points }) =>
    points.slice(1).some((end, i) => near(x, points[i].x, end.x) && near(y, points[i].y, end.y)),
  );
}

const snap = (n: number) => Math.round(n / 24) * 24;

/** The wide map: lines leave at the left edge of each of three columns. */
function wideNetwork(rng: Rng): Network {
  const hub = at(snap(rng.range(790, 836)), snap(rng.range(216, 248)));
  const lanes = [408, 492];
  const loop = { x: snap(rng.range(1080, 1120)), y: 336 };
  const back = 552;
  const enter = [snap(rng.range(672, 720)), snap(rng.range(948, 1008)), 72];

  const first = [at(enter[0], 0), at(enter[0], 96), at(hub.x, 96), at(hub.x, lanes[0]), at(12, lanes[0]), at(12, 600)];
  const second = [
    at(enter[1], 0),
    at(enter[1], 144),
    // A longer diagonal, so the third line crosses it clear of both bends.
    { ...at(hub.x + GAP, 144), cut: 48 },
    at(hub.x + GAP, lanes[1]),
    at(396, lanes[1]),
    at(396, 600),
  ];
  const third = [
    at(1296, enter[2]),
    at(hub.x + GAP * 2, enter[2]),
    at(hub.x + GAP * 2, loop.y),
    at(loop.x, loop.y),
    at(loop.x, back),
    at(780, back),
    at(780, 600),
  ];
  const services = [
    { points: first, stations: stopsAlong(at(hub.x - 40, lanes[0]), at(12, lanes[0]), 3) },
    { points: second, stations: stopsAlong(at(hub.x - 20, lanes[1]), at(396, lanes[1]), 3) },
    { points: third, stations: stopsAlong(at(loop.x, back), at(780, back), 3) },
  ].map((service, i) => ({ ...service, labels: STOPS[i] }));

  const east = loop.x + 80;
  const planned = [
    [at(744, 0), at(744, hub.y), at(east, hub.y), at(east, 456), at(3200, 456)],
    [at(3200, 132), at(1032, 132), at(1032, 420), at(944, 420), at(944, 0)],
    [at(1104, 0), at(1104, 180), at(3200, 180)],
    [at(3200, 288), at(984, 288), at(984, 468), at(3200, 468)],
    [at(3200, 384), at(1232, 384), at(1232, 0)],
    [at(3200, 516), at(1264, 516), at(1264, 240), at(3200, 240)],
  ];
  return { services, planned, interchange: hub };
}

/** Enter sideways below the links, then follow the left margin to each skill. */
function narrowNetwork(rng: Rng): Network {
  const hub = at(rng.int(0, 2) * 12 + 180, 126);
  const services = [184, 232, 280].map((lane, i) => {
    const track = 8 + i * GAP;
    const x = hub.x + i * GAP;
    const y = 20 + i * 28;
    const points = [at(1000, y), at(x, y), at(x, lane), at(track, lane), at(track, 340)];
    return { points, stations: [at((x + track) / 2 + 22, lane)], labels: [STOPS[i][0]] };
  });
  const planned = [
    [at(1000, 126), at(304, 126), at(304, 210), at(1000, 210)],
    [at(1000, 270), at(264, 270), at(264, 164), at(1000, 164)],
    [at(1000, 306), at(384, 306), at(384, 40), at(1000, 40)],
  ];
  return { services, planned, interchange: hub };
}

function LocalLines({ planned, services }: Pick<Network, "planned" | "services">) {
  return (
    <g className="map-planned" strokeWidth={3}>
      {planned.map((points, i) => (
        <g key={i}>
          <path d={chamfered(points, 24)} />
          {points.slice(1).map((end, j) => {
            const start = points[j];
            const length = Math.hypot(end.x - start.x, end.y - start.y);
            const count = Math.floor(length / 88);
            const stops = stopsAlong(start, end, count).filter((stop) => !isCovered(stop, services));
            return stops.map(({ x, y }) => (
              <circle key={j + "-" + x + "-" + y} cx={x} cy={y} r={4} className="map-stop" />
            ));
          })}
        </g>
      ))}
    </g>
  );
}

function Interchange({ x, y }: Point) {
  return (
    <g transform={`translate(${x + GAP} ${y})`}>
      <rect x={-41} y={-23} width={82} height={46} rx={23} className="map-stop" />
      <g className="map-hub">
        <rect x={-35} y={-17} width={70} height={34} rx={17} strokeWidth={5} />
        {[-GAP, 0, GAP].map((cx, i) => (
          <circle key={cx} cx={cx} cy={0} r={5.5} stroke="none" fill="currentColor" className={`line-${i + 1}`} />
        ))}
      </g>
    </g>
  );
}

interface MapProps {
  network: Network;
  className: string;
  width: number;
  height: number;
}

function Map({ network, className, width, height }: MapProps) {
  const { services, planned, interchange } = network;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} fill="none" className={className}>
      <LocalLines planned={planned} services={services} />
      {height === 600 && <path d="M1295 72H3200" className="line-3" stroke="currentColor" strokeWidth={LINE_WIDTH} />}
      <g transform={`translate(${interchange.x + GAP} ${interchange.y}) scale(${height === 340 ? 0.72 : 1})`} className="map-zone">
        <circle r={51} strokeWidth={14} />
        <circle r={67} strokeWidth={4} strokeDasharray="2 6" />
      </g>
      {services.map(({ points }, i) => (
        <g key={i} className={`line-${i + 1}`}>
          {/* The outer two lines lift off what they cross, evenly on both sides of the interchange. */}
          {i !== 1 && height === 600 && (
            <path d={chamfered(points.slice(0, i === 0 ? 4 : 3), 30)} className="map-bridge" strokeWidth={20} strokeLinejoin="round" />
          )}
          <path d={chamfered(points, 30)} stroke="currentColor" strokeWidth={LINE_WIDTH} strokeLinejoin="round" />
          <path d={chamfered(points, 30)} pathLength={1000} className="map-train" strokeWidth={4} strokeLinecap="round" />
        </g>
      ))}
      {services.map(({ stations, labels }, i) =>
        stations.map((stop, j) => (
          <g key={`${i}-${j}`} className={`line-${i + 1}`}>
            <circle cx={stop.x} cy={stop.y} r={7} className="map-stop" stroke="currentColor" strokeWidth={4} />
            <text x={stop.x} y={stop.y - 18} textAnchor="middle" className="map-label">
              {labels[j]}
            </text>
          </g>
        )),
      )}
      <Interchange {...interchange} />
    </svg>
  );
}

export default function Art({ seed }: { seed: string }) {
  return (
    <div data-testid="hero-art" data-art="line-map" aria-hidden="true" className="pointer-events-none">
      <Map
        network={wideNetwork(createRng(`line-map|${seed}`))}
        width={1152}
        height={600}
        className="hidden lg:block overflow-visible absolute inset-0 w-full h-full"
      />
      <div className="lg:hidden mt-6 h-[340px]">
        <Map
          network={narrowNetwork(createRng(`line-map|narrow|${seed}`))}
          width={1000}
          height={340}
          className="block max-w-none"
        />
      </div>
    </div>
  );
}
