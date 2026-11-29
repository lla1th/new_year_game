import { rect, type MapSpec } from '../mapSpec.ts';

/** Улица у дома — переходный экран (`docs/WORLD_MAP.md` §3 (1)). Разметка — по фону bg_street_home. */
const spec: MapSpec = {
  levelId: 'HOME', background: 'bg_street_home', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  walkable: [rect(40, 830, 1840, 230), rect(1260, 660, 420, 200)],
  hotspots: [
    { id: 'to_apartment', shape: rect(270, 330, 200, 470), approach: { x: 370, y: 880 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_square', shape: rect(1470, 470, 190, 190), approach: { x: 1500, y: 700 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 430, y: 900 }, spitz_spawn: { x: 520, y: 940 } },
};
export default { file: 'home_street', spec };
