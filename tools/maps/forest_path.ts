import { rect, type MapSpec } from '../mapSpec.ts';

/** Тёмный лес (`docs/WORLD_MAP.md` §3 (8)). Фон bg_forest — задача T13 (пока заглушка); разметка предварительная. */
const spec: MapSpec = {
  levelId: 'FOREST', background: 'bg_forest', pixelArt: false, footsteps: 'snow', music: 'mus_mystery',
  walkable: [rect(120, 800, 1700, 220)],
  hotspots: [
    { id: 'call', shape: rect(600, 250, 800, 500), approach: { x: 960, y: 900 }, facing: 'ur', cursor: 'talk' },
    { id: 'to_cave', shape: rect(1780, 560, 140, 460), approach: { x: 1740, y: 900 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_square', shape: rect(0, 560, 120, 460), approach: { x: 180, y: 900 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 260, y: 900 }, spitz_spawn: { x: 190, y: 930 } },
  sprites: [],
};
export default { file: 'forest_path', spec };
