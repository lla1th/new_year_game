import { rect, type MapSpec } from '../mapSpec.ts';

/** Экспресс: коридор (`docs/WORLD_MAP.md` §3 (6b)). Разметка — по bg_train_corridor. */
const spec: MapSpec = {
  levelId: 'STATION', background: 'bg_train_corridor', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  walkable: [rect(100, 850, 1800, 200)],
  hotspots: [
    { id: 'door_left', shape: rect(260, 230, 300, 620), approach: { x: 420, y: 900 }, facing: 'ul', cursor: 'eye' },
    { id: 'door_bryuzgin', shape: rect(770, 280, 200, 570), approach: { x: 870, y: 900 }, facing: 'ul', cursor: 'exit' },
    { id: 'door_third', shape: rect(1170, 330, 170, 520), approach: { x: 1250, y: 900 }, facing: 'ul', cursor: 'eye' },
    { id: 'wet_tracks', shape: rect(740, 880, 360, 120), approach: { x: 920, y: 970 }, facing: 'dl', cursor: 'eye' },
    { id: 'to_platform', shape: rect(0, 640, 110, 330), approach: { x: 170, y: 900 }, facing: 'dl', cursor: 'exit' },
    { id: 'to_dining', shape: rect(1720, 380, 190, 380), approach: { x: 1820, y: 880 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 300, y: 930 }, spitz_spawn: { x: 220, y: 950 }, from_dining: { x: 1780, y: 920 } },
  sprites: [],
};
export default { file: 'train_corridor', spec };
