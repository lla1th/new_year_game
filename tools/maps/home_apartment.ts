import { rect, type MapSpec } from '../mapSpec.ts';

/** Квартира Ксюши (`docs/WORLD_MAP.md` §3 (0)). Вид сбоку, пол — нижние ~40%. */
const spec: MapSpec = {
  levelId: 'HOME', background: 'bg_apartment', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  walkable: [rect(80, 640, 1760, 360)],
  blockers: [rect(560, 640, 460, 70)],   // диван (передний край)
  hotspots: [
    { id: 'wall_clock', shape: rect(300, 160, 160, 160), approach: { x: 380, y: 760 }, facing: 'ur', cursor: 'eye' },
    { id: 'window', shape: rect(1100, 160, 360, 300), approach: { x: 1280, y: 760 }, facing: 'ur', cursor: 'eye' },
    { id: 'tree', shape: rect(120, 280, 200, 400), approach: { x: 260, y: 820 }, facing: 'ul', cursor: 'eye' },
    { id: 'sofa', shape: rect(560, 480, 460, 220), approach: { x: 790, y: 780 }, facing: 'ur', cursor: 'hand' },
    { id: 'table', shape: rect(1100, 520, 220, 160), approach: { x: 1210, y: 760 }, facing: 'ur', cursor: 'hand' },
    { id: 'fridge', shape: rect(1480, 240, 200, 440), approach: { x: 1580, y: 760 }, facing: 'ur', cursor: 'hand' },
    { id: 'terrarium', shape: rect(1330, 380, 120, 100), approach: { x: 1390, y: 760 }, facing: 'ur', cursor: 'eye' },
    { id: 'door', shape: rect(1740, 220, 160, 460), approach: { x: 1760, y: 800 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 400, y: 860 }, spitz_spawn: { x: 790, y: 740 } },
};
export default { file: 'home_apartment', spec };
