import { rect, stretchX, type MapSpec } from '../mapSpec.ts';

/** Экспресс: вагон-ресторан (`docs/WORLD_MAP.md` §3 (6c)). Разметка — по bg_train_dining. */
const spec: MapSpec = {
  levelId: 'STATION', background: 'bg_train_dining', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  walkable: [rect(120, 800, 1780, 250)],
  hotspots: [
    { id: 'to_corridor', shape: rect(0, 190, 250, 520), approach: { x: 190, y: 840 }, facing: 'ul', cursor: 'exit' },
    { id: 'board', shape: rect(1130, 240, 340, 230), approach: { x: 1300, y: 830 }, facing: 'ur', cursor: 'hand' },
    { id: 'samovarova', shape: rect(300, 590, 220, 330), approach: { x: 400, y: 990 }, facing: 'ur', cursor: 'talk' },
    { id: 'fifa', shape: rect(540, 590, 200, 340), approach: { x: 640, y: 1000 }, facing: 'ur', cursor: 'talk' },
    { id: 'plombir', shape: rect(830, 600, 210, 330), approach: { x: 930, y: 990 }, facing: 'ur', cursor: 'talk' },
    { id: 'peacock', shape: rect(1130, 560, 280, 380), approach: { x: 1250, y: 1000 }, facing: 'ur', cursor: 'talk' },
    { id: 'ledenchik', shape: rect(1620, 590, 160, 340), approach: { x: 1700, y: 1000 }, facing: 'ul', cursor: 'talk' },
  ],
  points: { spawn: { x: 330, y: 880 }, spitz_spawn: { x: 260, y: 900 }, samovarova_a: { x: 410, y: 920 }, samovarova_b: { x: 560, y: 960 } },
  sprites: [
    { name: 'samovarova', anim: 'samovarova_pour', ambient: 'ambient.samovarova_pour', route: ['samovarova_a', 'samovarova_b'], texture: 'samovarova_body', pos: { x: 410, y: 920 }, depthY: 920 },
    { name: 'fifa', anim: 'fifa_sit', ambient: 'ambient.fifa_sit', canTurn: true, texture: 'fifa_body', pos: { x: 640, y: 880 }, depthY: 880 },
    { name: 'plombir', anim: 'plombir_fan', ambient: 'ambient.plombir_fan', canTurn: true, texture: 'plombir_body', pos: { x: 930, y: 960 }, depthY: 960 },
    { name: 'peacock', anim: 'beloper_sing', ambient: 'ambient.beloper_sing', canTurn: true, texture: 'beloper_body', pos: { x: 1250, y: 900 }, depthY: 900, flip: true },
    { name: 'ledenchik', anim: 'ledenchik_sleep', ambient: 'ambient.ledenchik_sleep', texture: 'ledenchik_body', pos: { x: 1700, y: 930 }, depthY: 930, flip: true },
  ],
};
export default { file: 'train_dining', spec: stretchX(spec, 2880) };
