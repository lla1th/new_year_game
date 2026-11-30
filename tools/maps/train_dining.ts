import { rect, type MapSpec } from '../mapSpec.ts';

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
  points: { spawn: { x: 330, y: 880 }, spitz_spawn: { x: 260, y: 900 } },
  sprites: [
    { name: 'samovarova', texture: 'samovarova_body', pos: { x: 410, y: 920 }, depthY: 920, rig: 'samovarova' },
    { name: 'fifa', texture: 'fifa_body', pos: { x: 640, y: 930 }, depthY: 930, rig: 'fifa' },
    { name: 'plombir', texture: 'plombir_body', pos: { x: 930, y: 930 }, depthY: 930, rig: 'plombir' },
    { name: 'peacock', texture: 'beloper_body', pos: { x: 1250, y: 940 }, depthY: 940, rig: 'peacock', flip: true },
    { name: 'ledenchik', texture: 'ledenchik_body', pos: { x: 1700, y: 930 }, depthY: 930, rig: 'ledenchik', flip: true },
  ],
};
export default { file: 'train_dining', spec };
