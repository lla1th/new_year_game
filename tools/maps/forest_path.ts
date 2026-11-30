import { rect, type MapSpec } from '../mapSpec.ts';

/** Тёмный лес (`docs/WORLD_MAP.md` §3 (8)). Фон bg_forest — задача T13 (пока заглушка); разметка предварительная. */
const spec: MapSpec = {
  levelId: 'FOREST', background: 'bg_forest', pixelArt: false, footsteps: 'snow', music: 'mus_mystery',
  walkable: [rect(120, 800, 1700, 220)],
  hotspots: [
    { id: 'call', shape: rect(700, 330, 520, 420), approach: { x: 960, y: 900 }, facing: 'ur', cursor: 'talk' },
    { id: 'path_left', shape: rect(150, 300, 450, 480), approach: { x: 420, y: 900 }, facing: 'ul', cursor: 'hand' },
    { id: 'path_ahead', shape: rect(700, 100, 520, 220), approach: { x: 960, y: 880 }, facing: 'ur', cursor: 'hand' },
    { id: 'path_right', shape: rect(1260, 250, 450, 520), approach: { x: 1500, y: 900 }, facing: 'ur', cursor: 'hand' },
    { id: 'to_cave', shape: rect(1780, 560, 140, 460), approach: { x: 1740, y: 900 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_square', shape: rect(0, 560, 120, 460), approach: { x: 180, y: 900 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 260, y: 900 }, spitz_spawn: { x: 190, y: 930 } },
  sprites: [
    { name: 'snow_left', texture: 'forest_snow', pos: { x: 380, y: 520 }, depthY: 520 },
    { name: 'snow_ahead', texture: 'forest_snow', pos: { x: 960, y: 260 }, depthY: 260 },
    { name: 'snow_right', texture: 'forest_snow', pos: { x: 1480, y: 520 }, depthY: 520 },
  ],
};
export default { file: 'forest_path', spec };
