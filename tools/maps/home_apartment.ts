import { rect, type MapSpec } from '../mapSpec.ts';

/** Квартира Ксюши (`docs/WORLD_MAP.md` §3 (0)). Разметка — по фону bg_apartment (ChatGPT, T06). */
const spec: MapSpec = {
  levelId: 'HOME', background: 'bg_apartment', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  walkable: [rect(40, 770, 1840, 290)],
  blockers: [rect(30, 770, 560, 90)],   // передний край дивана
  hotspots: [
    { id: 'wall_clock', shape: rect(110, 60, 220, 420), approach: { x: 340, y: 900 }, facing: 'ul', cursor: 'eye' },
    { id: 'tree', shape: rect(460, 170, 300, 580), approach: { x: 610, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'window', shape: rect(770, 60, 190, 500), approach: { x: 860, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'sofa', shape: rect(30, 500, 540, 340), approach: { x: 420, y: 900 }, facing: 'ul', cursor: 'hand' },
    { id: 'table', shape: rect(830, 560, 470, 200), approach: { x: 1070, y: 880 }, facing: 'ur', cursor: 'hand' },
    { id: 'terrarium', shape: rect(1060, 290, 230, 130), approach: { x: 1170, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'fridge', shape: rect(1340, 315, 210, 420), approach: { x: 1450, y: 880 }, facing: 'ur', cursor: 'hand' },
    { id: 'door', shape: rect(1600, 200, 270, 560), approach: { x: 1730, y: 880 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 760, y: 930 }, spitz_spawn: { x: 380, y: 900 } },
};
export default { file: 'home_apartment', spec };
