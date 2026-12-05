import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Пещера Василисы (`docs/WORLD_MAP.md` §3 (9)). Фон `bg_cave_t23.png` + `fg_cave_t23.png` (правый край скалы).
 * Опоры (ART_BIBLE T23): Василиса в гнезде — низ (1040, 777); Ксюша берёт её, стоя в (890, 930); мешок с деталями — низ (540, 748);
 * рисунок на уступе (1510, 691), доска над правым уступом; проём из леса — низ (144, 740).
 */
const spec: MapSpec = {
  levelId: 'CAVE', background: 'bg_cave', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  depthScale: { stops: [[740, 0.7], [930, 0.96], [1060, 1.02]] },
  walkable: [[
    { x: 100, y: 740 }, { x: 280, y: 750 }, { x: 415, y: 838 }, { x: 1730, y: 838 },
    { x: 1720, y: 1060 }, { x: 100, y: 1060 },
  ]],
  blockers: [rect(790, 760, 430, 99)],
  hotspots: [
    { id: 'sack', shape: rect(413, 530, 258, 224), approach: { x: 560, y: 900 }, facing: 'ul', cursor: 'eye' },
    { id: 'board', shape: rect(1380, 270, 386, 340), approach: { x: 1400, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'drawing', shape: rect(1498, 610, 245, 110), approach: { x: 1520, y: 920 }, facing: 'ur', cursor: 'eye' },
    { id: 'vasilisa', shape: rect(930, 620, 220, 170), approach: { x: 890, y: 930 }, facing: 'ur', cursor: 'talk' },
    { id: 'to_forest', shape: rect(0, 430, 260, 380), approach: { x: 220, y: 860 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 320, y: 900 }, spitz_spawn: { x: 240, y: 930 } },
  sprites: [
    // Мешок с деталями часов
    { name: 'sack', texture: 'prop_clock_parts_sack', pos: { x: 542, y: 754 } },
    // Доска с планом
    { name: 'board', texture: 'prop_plan_board', pos: { x: 1573, y: 610 }, scale: 0.72 },
    // Рисунок хранителя
    { name: 'drawing', texture: 'prop_drawing_keeper', pos: { x: 1557, y: 720 }, scale: 0.36 },
    // Рисунок котёнка Василисы
    { name: 'kitten_drawing', texture: 'vasilisa_kitten_drawing', pos: { x: 1678, y: 720 }, scale: 0.36 },
    // Василиса (замороженная)
    { name: 'vasilisa', ambient: 'ambient.vasilisa', texture: 'vasilisa_frozen', pos: { x: 1040, y: 777 }, frozenUntil: 'CAVE_DONE' },
  ],
};
export default { file: 'cave_inside', spec };
