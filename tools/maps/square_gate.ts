import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Площадь: городские ворота (отдельный экран, ART_BIBLE T23). Фон `bg_square_gate_t23.png`, 1920×1080.
 * Опоры: створки `prop_town_gate_*` при 145% — верхний левый угол (1065, 413) (низ по центру ≈ (1316, 842));
 * Сова на снегу левого столба (936, 456), 90%; Ксюша и шпиц перед воротами Y≈960, 96%; дорога назад — слева.
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square_gate', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  depthScale: { stops: [[780, 0.7], [960, 0.96], [1060, 1.02]] },
  walkable: [rect(40, 880, 1840, 180), rect(1110, 840, 420, 72),
    [{ x: 420, y: 765 }, { x: 585, y: 765 }, { x: 700, y: 895 }, { x: 400, y: 895 }],
  ],
  blockers: [rect(800, 815, 300, 79), rect(1530, 810, 240, 91)],
  hotspots: [
    { id: 'gate', shape: rect(1065, 413, 502, 430), approach: { x: 1316, y: 871 }, facing: 'ur', cursor: 'exit' },
    { id: 'owl', shape: rect(850, 300, 180, 240), approach: { x: 1150, y: 916 }, facing: 'ul', cursor: 'talk', enabledIf: 'DEDUCED' },
    { id: 'to_square', shape: rect(410, 550, 170, 270), approach: { x: 510, y: 825 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 490, y: 907 }, spitz_spawn: { x: 440, y: 945 },
    spawn_from_path: { x: 1316, y: 871 }, spitz_from_path: { x: 1255, y: 899 }, },
  sprites: [
    // Ворота закрыты
    { name: 'gate_closed', texture: 'prop_town_gate_closed', pos: { x: 1316, y: 842 }, scale: 1.45, hideIf: 'GATES_OPEN' },
    // Ворота открыты
    { name: 'gate_open', texture: 'prop_town_gate_open', pos: { x: 1316, y: 842 }, scale: 1.45, showIf: 'GATES_OPEN' },
    // Сова появляется у ворот после озарения: спит, после лая шпица — вяжет
    // Сова-бабушка (спит на столбе)
    { name: 'owl', anim: 'owl_sleep', ambient: 'ambient.owl_sleep', texture: 'owl_body', pos: { x: 936, y: 456 }, scale: 0.9, showIf: 'DEDUCED', hideIf: 'GATES_OPEN' },
    // Сова-бабушка, проснувшаяся (вяжет)
    { name: 'owl_awake', anim: 'owl_knit', ambient: 'ambient.owl_knit', speaker: 'owl', texture: 'owl_body', pos: { x: 936, y: 456 }, scale: 0.9, showIf: 'GATES_OPEN' },
  ],
};
export default { file: 'square_gate', spec };
