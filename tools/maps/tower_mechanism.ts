import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Второй этаж Часовой башни (`docs/superpowers/specs/2026-11-30-v2-mechanics-staging-design.md` §4.1).
 * Фон `bg_tower_mechanism_t23.png`. Опоры (ART_BIBLE T23): нижняя ступень лестницы (196, 819), щель (782, 786),
 * ручка шкафчика (1740, 594), ось крюка X=648, пол Y≈932; полка Совы справа (1570, 624).
 */
const spec: MapSpec = {
  levelId: 'CHAPEL', background: 'bg_tower_mechanism', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  walkable: [rect(100, 870, 1700, 190), rect(140, 800, 220, 80)],
  hotspots: [
    { id: 'mechanism', shape: rect(900, 70, 680, 520), approach: { x: 1200, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'cabinet', shape: rect(1620, 380, 260, 440), approach: { x: 1700, y: 930 }, facing: 'ur', cursor: 'gear' },
    { id: 'gap', shape: rect(720, 730, 130, 110), approach: { x: 790, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_chapel', shape: rect(40, 380, 300, 440), approach: { x: 240, y: 880 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 320, y: 920 }, spitz_spawn: { x: 400, y: 960 } },
  sprites: [],
};
export default { file: 'tower_mechanism', spec };
