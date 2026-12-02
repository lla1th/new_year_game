import { rect, type MapSpec } from '../mapSpec.ts';

/** Финальный кадр праздника дома после вызова Курьера. Персонажи уже расставлены на иллюстрации. */
const spec: MapSpec = {
  levelId: 'HOME', background: 'bg_apartment_party', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  walkable: [rect(40, 900, 1840, 160)],
  hotspots: [],
  points: { spawn: { x: 760, y: 992 } },
};
export default { file: 'home_party', spec };
