import { rect, type MapSpec } from '../mapSpec.ts';

/** Экран-заглушка района: пустая комната с выходом на площадь. Заменяется настоящими экранами в планах 1–4. */
const spec: MapSpec = {
  levelId: 'STUB', background: 'bg_stub', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  walkable: [rect(80, 560, 1760, 440)],
  hotspots: [
    { id: 'exit', shape: rect(1740, 300, 140, 360), approach: { x: 1700, y: 800 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 400, y: 820 }, spitz_spawn: { x: 320, y: 860 } },
};
export default { file: 'stub', spec };
