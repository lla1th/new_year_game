import { rect, type MapSpec } from '../mapSpec.ts';

/** Вокзал: перрон (`docs/WORLD_MAP.md` §3 (6a)). Разметка — по bg_station. */
const spec: MapSpec = {
  levelId: 'STATION', background: 'bg_station', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  walkable: [rect(180, 790, 374, 270), rect(546, 853, 120, 115), rect(650, 790, 1230, 270)],
  blockers: [rect(530, 790, 140, 271)],
  blockersUntil: 'STATION_TURNSTILE_OPEN',
  hotspots: [
    { id: 'loco', shape: rect(300, 260, 780, 470), approach: { x: 490, y: 830 }, facing: 'ur', cursor: 'eye' },
    { id: 'turnstile', shape: rect(330, 660, 260, 300), approach: { x: 470, y: 920 }, facing: 'ur', cursor: 'hand' },
    { id: 'walrus', shape: rect(680, 620, 170, 320), approach: { x: 490, y: 870 }, facing: 'ur', cursor: 'talk' },
    { id: 'bin', shape: rect(950, 690, 200, 260), approach: { x: 1050, y: 1000 }, facing: 'ur', cursor: 'hand', enabledIf: 'STATION_TURNSTILE_OPEN' },
    { id: 'train_door', shape: rect(1170, 440, 120, 230), approach: { x: 1230, y: 820 }, facing: 'ur', cursor: 'exit', enabledIf: 'STATION_TURNSTILE_OPEN' },
    { id: 'to_factory', shape: rect(210, 1010, 310, 70), approach: { x: 360, y: 1040 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 340, y: 980 }, spitz_spawn: { x: 255, y: 995 }, from_train: { x: 1230, y: 820 } },
  sprites: [
    { name: 'crate_back', texture: 'station_crate', pos: { x: 602, y: 840 }, depthY: 840, scale: 0.88 },
    { name: 'crate_gate', texture: 'station_crate', pos: { x: 602, y: 934 }, depthY: 934, hideIf: 'STATION_TURNSTILE_OPEN' },
    { name: 'crate_front', texture: 'station_crate', pos: { x: 602, y: 1030 }, depthY: 1030 },

    { name: 'bin', texture: 'prop_trash_bin', pos: { x: 1050, y: 940 }, depthY: 940 },
    { name: 'walrus', texture: 'walrus_inspector_body', pos: { x: 765, y: 930 }, depthY: 930, rig: 'walrus', flip: true },
  ],
};
export default { file: 'station_platform', spec };
