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
      const t = Math.min(cut, length / 2) / length;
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

const snap = (n: number) => Math.round(n / 24) * 24;

/** The wide map: lines leave at the left edge of each of three columns. */
function wideNetwork(rng: Rng): Network {
  const hub = at(snap(rng.range(740, 850)), snap(rng.range(190, 250)));
  const lanes = [snap(rng.range(400, 425)), snap(rng.range(490, 520))];
  const loop = { x: snap(rng.range(1060, 1120)), y: snap(rng.range(300, 340)) };
  const back = snap(rng.range(550, 575));
  const enter = [rng.int(0, 1) ? snap(rng.range(660, 720)) : hub.x, snap(rng.range(900, 980)), snap(rng.range(60, 120))];

  const first = [at(enter[0], 0), at(enter[0], 96), at(hub.x, 96), at(hub.x, lanes[0]), at(12, lanes[0]), at(12, 640)];
  const second = [
    at(enter[1], 0),
    at(enter[1], 144),
    at(hub.x + GAP, 144),
    at(hub.x + GAP, lanes[1]),
    at(396, lanes[1]),
    at(396, 640),
  ];
  const third = [
    at(1152, enter[2]),
    at(hub.x + GAP * 2, enter[2]),
    at(hub.x + GAP * 2, loop.y),
    at(loop.x, loop.y),
    at(loop.x, back),
    at(780, back),
    at(780, 640),
  ];
  const services = [
    { points: first, stations: stopsAlong(at(hub.x - 40, lanes[0]), at(12, lanes[0]), 3) },
    { points: second, stations: stopsAlong(at(hub.x - 20, lanes[1]), at(396, lanes[1]), 3) },
    { points: third, stations: stopsAlong(at(loop.x, back), at(780, back), 3) },
  ].map((service, i) => ({ ...service, labels: STOPS[i] }));

  const planned = Array.from({ length: 5 }, () => {
    const x = snap(rng.range(700, 1130));
    const turn = snap(rng.range(60, 600));
    const down = snap(rng.range(300, 620));
    return rng.int(0, 1)
      ? [at(1152, turn), at(x, turn), at(x, 640)]
      : [at(x, 0), at(x, down), at(1152, down)];
  });
  return { services, planned, interchange: hub };
}

/** The narrow map: lines gather into three parallel tracks down the left edge. */
function narrowNetwork(rng: Rng): Network {
  const hub = at(snap(rng.range(190, 250)), 110);
  const lanes = [168, 208, 248];
  const services = lanes.map((lane, i) => {
    const track = 8 + i * GAP;
    const x = hub.x + i * GAP;
    const entry = [at(hub.x, 0), at(hub.x + 90 + rng.int(0, 2) * 24, 0), at(1000, 60)][i];
    const points =
      i === 2
        ? [entry, at(x, 60), at(x, lane), at(track, lane), at(track, 320)]
        : [entry, at(entry.x, 40), at(x, 40), at(x, lane), at(track, lane), at(track, 320)];
    return { points, stations: [at(Math.round((x + track) / 2) + 24, lane)], labels: [STOPS[i][0]] };
  });
  const planned = [
    [at(320, 0), at(320, 150 + rng.int(0, 3) * 24), at(1000, 150)],
    [at(1000, 230), at(288, 230), at(288, 320)],
    [at(600, 0), at(600, 200), at(430, 200), at(430, 320)],
  ];
  return { services, planned, interchange: hub };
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
      {planned.map((points, i) => (
        <path key={i} d={chamfered(points, 36)} className="map-planned" strokeWidth={4} />
      ))}
      {services.map(({ points }, i) => (
        <g key={i} className={`line-${i + 1}`}>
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
      <rect
        x={interchange.x - 13}
        y={interchange.y - 13}
        width={GAP * 2 + 26}
        height={26}
        rx={13}
        className="map-hub"
        strokeWidth={5}
      />
    </svg>
  );
}

export default function Art({ seed }: { seed: string }) {
  return (
    <div data-testid="hero-art" data-art="line-map" aria-hidden="true" className="pointer-events-none">
      <Map
        network={wideNetwork(createRng(`line-map|${seed}`))}
        width={1152}
        height={640}
        className="hidden lg:block absolute inset-0 w-full h-full"
      />
      <div className="lg:hidden overflow-hidden h-80">
        <Map
          network={narrowNetwork(createRng(`line-map|narrow|${seed}`))}
          width={1000}
          height={320}
          className="block max-w-none"
        />
      </div>
    </div>
  );
}
