import { rect, type MapSpec } from '../mapSpec.ts';

/** Часовня у подножия Часовой башни (`docs/WORLD_MAP.md` §3 (2)). */
const spec: MapSpec = {
  levelId: 'CHAPEL', background: 'bg_chapel', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  walkable: [rect(80, 620, 1760, 400)],
  blockers: [rect(960, 620, 420, 80)],   // верстак
  hotspots: [
    { id: 'snail', shape: rect(1040, 440, 200, 200), approach: { x: 1140, y: 780 }, facing: 'ur', cursor: 'talk' },
    { id: 'clock', shape: rect(620, 80, 420, 420), approach: { x: 830, y: 740 }, facing: 'ur', cursor: 'eye' },
    { id: 'bench', shape: rect(960, 560, 420, 140), approach: { x: 1300, y: 780 }, facing: 'ur', cursor: 'eye' },
    { id: 'cage', shape: rect(240, 300, 260, 380), approach: { x: 370, y: 760 }, facing: 'ul', cursor: 'eye' },
    { id: 'tik', shape: rect(1420, 600, 110, 130), approach: { x: 1470, y: 800 }, facing: 'ur', cursor: 'talk' },
    { id: 'tak', shape: rect(1560, 600, 110, 130), approach: { x: 1610, y: 800 }, facing: 'ur', cursor: 'talk' },
    { id: 'pendulum', shape: rect(760, 500, 120, 220), approach: { x: 820, y: 800 }, facing: 'ur', cursor: 'talk' },
    { id: 'door', shape: rect(80, 260, 140, 420), approach: { x: 180, y: 800 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 260, y: 860 }, spitz_spawn: { x: 340, y: 900 } },
  sprites: [
    { name: 'snail', texture: 'snail_idle', pos: { x: 1140, y: 640 }, depthY: 641 },
    { name: 'tik', texture: 'tik_idle', pos: { x: 1475, y: 730 }, depthY: 731 },
    { name: 'tak', texture: 'tak_idle', pos: { x: 1615, y: 730 }, depthY: 731 },
    { name: 'pendulum', texture: 'pendulum_idle', pos: { x: 820, y: 720 }, depthY: 721 },
  ],
};
export default { file: 'chapel', spec };
