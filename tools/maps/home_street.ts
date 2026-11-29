import { rect, type MapSpec } from '../mapSpec.ts';

/** Улица у дома — переходный экран (`docs/WORLD_MAP.md` §3 (1)). */
const spec: MapSpec = {
  levelId: 'HOME', background: 'bg_street_home', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  walkable: [rect(60, 640, 1800, 380)],
  hotspots: [
    { id: 'to_apartment', shape: rect(80, 300, 200, 380), approach: { x: 200, y: 800 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_square', shape: rect(1700, 300, 200, 380), approach: { x: 1760, y: 800 }, facing: 'ur', cursor: 'exit' },
    { id: 'neighbor', shape: rect(900, 420, 120, 280), approach: { x: 960, y: 800 }, facing: 'ur', cursor: 'eye' },
  ],
  points: { spawn: { x: 260, y: 840 }, spitz_spawn: { x: 340, y: 880 } },
  sprites: [{ name: 'neighbor', texture: 'neighbor_frozen', pos: { x: 960, y: 700 }, depthY: 700, frozenUntil: 'MIDNIGHT' }],
};
export default { file: 'home_street', spec };
