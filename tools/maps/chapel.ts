import { rect, type MapSpec } from '../mapSpec.ts';

/** Часовня у подножия Часовой башни (`docs/WORLD_MAP.md` §3 (2)). Разметка — по фону bg_chapel. */
const spec: MapSpec = {
  levelId: 'CHAPEL', background: 'bg_chapel', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  walkable: [rect(40, 800, 1840, 260), rect(60, 740, 240, 80)],
  hotspots: [
    { id: 'door', shape: rect(30, 380, 260, 400), approach: { x: 170, y: 830 }, facing: 'ul', cursor: 'exit' },
    { id: 'clock', shape: rect(870, 60, 520, 520), approach: { x: 1050, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'bench', shape: rect(340, 560, 470, 220), approach: { x: 640, y: 860 }, facing: 'ur', cursor: 'eye' },
    { id: 'snail', shape: rect(1020, 640, 280, 260), approach: { x: 900, y: 930 }, facing: 'ur', cursor: 'talk' },
    { id: 'cage', shape: rect(250, 560, 300, 360), approach: { x: 560, y: 930 }, facing: 'ul', cursor: 'eye' },
    { id: 'tik', shape: rect(1440, 520, 120, 120), approach: { x: 1500, y: 860 }, facing: 'ur', cursor: 'talk' },
    { id: 'tak', shape: rect(1580, 520, 120, 120), approach: { x: 1640, y: 860 }, facing: 'ur', cursor: 'talk' },
    { id: 'stairs', shape: rect(1730, 340, 170, 440), approach: { x: 1790, y: 900 }, facing: 'ur', cursor: 'exit' },
    { id: 'pendulum', shape: rect(770, 640, 110, 250), approach: { x: 900, y: 920 }, facing: 'ul', cursor: 'talk' },
  ],
  points: { spawn: { x: 300, y: 880 }, spitz_spawn: { x: 380, y: 920 } },
  sprites: [
    { name: 'snail', texture: 'snail_body', pos: { x: 1160, y: 900 }, depthY: 900, flip: true },
    { name: 'tik', texture: 'tik', pos: { x: 1500, y: 640 }, depthY: 640 },
    { name: 'tak', texture: 'tak', pos: { x: 1640, y: 640 }, depthY: 640 },
    { name: 'pendulum', texture: 'pendulum', pos: { x: 825, y: 890 }, depthY: 890 },
    { name: 'cage', texture: 'prop_golden_cage_closed', pos: { x: 400, y: 920 }, depthY: 920, scale: 0.55 },
  ],
};
export default { file: 'chapel', spec };
