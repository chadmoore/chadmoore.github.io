/** A piece of each storey, to mark its skill in the text: window, bars, keyhole. */
import { Block, Keyhole, leftWall, Panel, rightWall, type Solid } from "./Iso";

const CUBE: Solid = { x: 0, y: 0, z: 0, w: 40, d: 40, h: 40 };

function Window() {
  const [left, right] = [leftWall(CUBE), rightWall(CUBE)];
  return (
    <>
      <Block tone="coral" {...CUBE} />
      <Panel wall={left} className="screen" at={[6, 7]} size={[28, 26]} />
      <Panel wall={left} className="ink" at={[6, 27]} size={[28, 6]} />
      <Panel wall={left} className="teal face-left" at={[10, 11]} size={[11, 12]} />
      <Panel wall={left} className="mustard face-left" at={[24, 11]} size={[6, 12]} />
      <Panel wall={right} className="lit" at={[8, 10]} size={[9, 18]} />
      <Panel wall={right} className="lit" at={[23, 10]} size={[9, 18]} />
    </>
  );
}

function Bars() {
  return [16, 30, 46].map((h, i) => (
    <Block key={h} tone="mustard" x={i * 15} y={28 - i * 14} z={0} w={12} d={12} h={h} />
  ));
}

function Gate() {
  return (
    <>
      <Block tone="teal" {...CUBE} />
      <Keyhole wall={leftWall(CUBE)} className="glow" at={[20, 25]} r={6.5} />
      <Keyhole wall={rightWall(CUBE)} className="hollow" at={[20, 25]} r={6.5} />
    </>
  );
}

const PIECES = [Window, Bars, Gate];

export default function Emblem({ index }: { index: number }) {
  const Piece = PIECES[index % PIECES.length];
  return (
    <svg viewBox="-36 -44 72 86" aria-hidden="true" className="w-14 lg:w-16 h-auto shrink-0">
      <Piece />
    </svg>
  );
}
