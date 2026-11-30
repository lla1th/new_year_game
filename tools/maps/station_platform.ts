import { rect, stretchX, type MapSpec } from '../mapSpec.ts';

/** Вокзал: перрон (`docs/WORLD_MAP.md` §3 (6a)). Разметка — по bg_station. */
const spec: MapSpec = {
  levelId: 'STATION', background: 'bg_station', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  walkable: [rect(180, 790, 1700, 270)],
  hotspots: [
    { id: 'loco', shape: rect(300, 260, 780, 480), approach: { x: 800, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'turnstile', shape: rect(330, 660, 260, 300), approach: { x: 470, y: 1010 }, facing: 'ur', cursor: 'hand' },
    { id: 'walrus', shape: rect(680, 620, 170, 320), approach: { x: 900, y: 960 }, facing: 'ul', cursor: 'talk' },
    { id: 'bin', shape: rect(950, 690, 200, 260), approach: { x: 1050, y: 1000 }, facing: 'ur', cursor: 'hand' },
    { id: 'train_door', shape: rect(1170, 440, 120, 230), approach: { x: 1230, y: 820 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_factory', shape: rect(300, 1010, 600, 70), approach: { x: 600, y: 1040 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 650, y: 1000 }, spitz_spawn: { x: 560, y: 1020 } },
  sprites: [
    { name: 'bin', texture: 'prop_trash_bin', pos: { x: 1050, y: 940 }, depthY: 940 },
    { name: 'walrus', anim: 'walrus_tickets', ambient: 'ambient.walrus_tickets', texture: 'walrus_inspector_body', pos: { x: 765, y: 930 }, depthY: 930, frozenUntil: 'MIDNIGHT' },
  ],
};
export default { file: 'station_platform', spec: stretchX(spec, 2880) };
