import { rect, type MapSpec } from '../mapSpec.ts';

/** Второй этаж Часовой башни: механизм Часов изнутри, шкафчик хранителя, щель у пола (`docs/superpowers/specs/2026-11-30-v2-mechanics-staging-design.md` §4.1). Разметка временная — под заглушку фона. */
const spec: MapSpec = {
  levelId: 'CHAPEL', background: 'bg_tower_mechanism', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  walkable: [rect(100, 800, 1700, 240)],
  hotspots: [
    { id: 'mechanism', shape: rect(200, 80, 1200, 560), approach: { x: 800, y: 860 }, facing: 'ur', cursor: 'eye' },
    { id: 'cabinet', shape: rect(1500, 500, 260, 380), approach: { x: 1560, y: 920 }, facing: 'ur', cursor: 'gear' },
    { id: 'gap', shape: rect(600, 900, 260, 120), approach: { x: 730, y: 860 }, facing: 'dr', cursor: 'eye' },
    { id: 'to_chapel', shape: rect(20, 420, 160, 380), approach: { x: 220, y: 880 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 300, y: 900 }, spitz_spawn: { x: 380, y: 940 } },
  sprites: [],
};
export default { file: 'tower_mechanism', spec };
