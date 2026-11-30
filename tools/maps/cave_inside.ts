import { rect, type MapSpec } from '../mapSpec.ts';

/** Пещера Василисы (`docs/WORLD_MAP.md` §3 (9)). Фон bg_cave — задача T13 (пока заглушка); разметка предварительная. */
const spec: MapSpec = {
  levelId: 'CAVE', background: 'bg_cave', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  walkable: [rect(150, 800, 1620, 220)],
  hotspots: [
    { id: 'sack', shape: rect(250, 640, 260, 280), approach: { x: 420, y: 960 }, facing: 'ul', cursor: 'eye' },
    { id: 'board', shape: rect(1250, 180, 460, 380), approach: { x: 1400, y: 860 }, facing: 'ur', cursor: 'eye' },
    { id: 'drawing', shape: rect(1480, 620, 250, 280), approach: { x: 1560, y: 950 }, facing: 'ur', cursor: 'eye' },
    { id: 'vasilisa', shape: rect(760, 640, 300, 300), approach: { x: 760, y: 980 }, facing: 'ur', cursor: 'talk' },
    { id: 'to_forest', shape: rect(0, 560, 120, 460), approach: { x: 200, y: 900 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 300, y: 900 }, spitz_spawn: { x: 230, y: 930 } },
  sprites: [
    { name: 'vasilisa', ambient: 'ambient.vasilisa', texture: 'vasilisa_curled', pos: { x: 910, y: 930 }, depthY: 930, frozenUntil: 'CAVE_DONE' },
  ],
};
export default { file: 'cave_inside', spec };
