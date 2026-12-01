import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Площадь: городские ворота (отдельный экран, ART_BIBLE T23). Фон `bg_square_gate_t23.png`, 1920×1080.
 * Опоры: створки `prop_town_gate_*` при 145% — верхний левый угол (1065, 413) (низ по центру ≈ (1316, 842));
 * Сова на снегу левого столба (936, 456), 90%; Ксюша и шпиц перед воротами Y≈960, 96%; дорога назад — слева.
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square_gate', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  depthScale: { stops: [[0, 0.96]] },
  walkable: [rect(40, 880, 1840, 180)],
  hotspots: [
    { id: 'gate', shape: rect(1065, 413, 502, 430), approach: { x: 1316, y: 940 }, facing: 'ur', cursor: 'exit' },
    { id: 'owl', shape: rect(850, 300, 180, 240), approach: { x: 940, y: 940 }, facing: 'ur', cursor: 'talk', enabledIf: 'DEDUCED' },
    { id: 'to_square', shape: rect(0, 700, 180, 360), approach: { x: 220, y: 950 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 260, y: 960 }, spitz_spawn: { x: 180, y: 990 } },
  sprites: [
    { name: 'gate_closed', texture: 'prop_town_gate_closed', pos: { x: 1316, y: 842 }, depthY: 842, scale: 1.45, hideIf: 'GATES_OPEN' },
    { name: 'gate_open', texture: 'prop_town_gate_open', pos: { x: 1316, y: 842 }, depthY: 842, scale: 1.45, showIf: 'GATES_OPEN' },
    // Сова появляется у ворот после озарения: спит, после лая шпица — вяжет
    { name: 'owl', anim: 'owl_sleep', ambient: 'ambient.owl_sleep', texture: 'owl_body', pos: { x: 936, y: 456 }, depthY: 456, scale: 0.9, showIf: 'DEDUCED', hideIf: 'GATES_OPEN' },
    { name: 'owl_awake', anim: 'owl_knit', ambient: 'ambient.owl_knit', speaker: 'owl', texture: 'owl_body', pos: { x: 936, y: 456 }, depthY: 456, scale: 0.9, showIf: 'GATES_OPEN' },
  ],
};
export default { file: 'square_gate', spec };
