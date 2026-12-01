import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Площадь: под ёлкой (экран подхода, ART_BIBLE T23). Фон `bg_square_tree_t23.png`, 1920×1080.
 * Опоры: подход с площади — подошвы (1100, 1020) → (1205, 951) → (1280, 889), Ксюша 98% → 94%;
 * Света на верхней ступени стремянки (1510, 811), стремянка 42%, обе отражены влево; шпиц на мостовой (1080, 1009).
 * Верхушка ёлки выше кадра: звезда зажигается на общем плане площади (спрайт `tree_star` в карте `square`).
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square_tree', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  depthScale: { stops: [[889, 0.94], [1020, 0.98]] },
  walkable: [rect(500, 880, 1400, 180)],
  hotspots: [
    { id: 'tree', shape: rect(150, 0, 1100, 830), approach: { x: 1150, y: 920 }, facing: 'ul', cursor: 'eye' },
    { id: 'sveta', shape: rect(1400, 480, 220, 380), approach: { x: 1280, y: 889 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_square', shape: rect(700, 1010, 700, 70), approach: { x: 1100, y: 1040 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 1100, y: 1020 }, spitz_spawn: { x: 1080, y: 1009 } },
  sprites: [
    // Стремянка: верхняя ступень на (1510, 811) — низ спрайта на 170 px ниже; рисуется под Светой
    { name: 'stepladder', texture: 'prop_stepladder', pos: { x: 1510, y: 981 }, depthY: 800, scale: 0.42, flip: true },
    { name: 'sveta', texture: 'sveta_body', pos: { x: 1510, y: 811 }, depthY: 811, frozenUntil: 'SVETA_THAWED', flip: true, ambient: 'ambient.sveta' },
  ],
};
export default { file: 'square_tree', spec };
