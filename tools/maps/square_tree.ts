import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Площадь: под ёлкой (экран подхода, ART_BIBLE T23). Фон `bg_square_tree_t23.png`, 1920×1080.
 * Опоры: подход с площади — подошвы (1100, 1020) → (1205, 951) → (1280, 889), Ксюша 98% → 94%;
 * Света на верхней ступени стремянки (1510, 811), стремянка 42%, обе отражены влево; шпиц на мостовой (1080, 1009).
 * Верхушка ёлки выше кадра: звезда зажигается на общем плане площади (спрайт `tree_star` в карте `square`).
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square_tree', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  depthScale: { stops: [[750, 0.78], [889, 0.94], [1020, 0.98], [1060, 1]] },
  walkable: [[
    { x: 30, y: 845 }, { x: 160, y: 845 }, { x: 310, y: 888 }, { x: 1150, y: 888 },
    { x: 1340, y: 820 }, { x: 1395, y: 750 }, { x: 1810, y: 815 }, { x: 1880, y: 1060 },
    { x: 30, y: 1060 },
  ]],
  blockers: [rect(1450, 935, 120, 55)],
  hotspots: [
    { id: 'tree', shape: rect(150, 0, 1100, 830), approach: { x: 1150, y: 920 }, facing: 'ul', cursor: 'eye' },
    { id: 'sveta', shape: rect(1400, 480, 220, 380), approach: { x: 1280, y: 889 }, facing: 'ur', cursor: 'eye' },
    { id: 'sveta_tinsel', shape: rect(1405, 800, 82, 72), approach: { x: 1280, y: 889 }, facing: 'ur', cursor: 'eye', enabledIf: 'SVETA_THAWED' },
    { id: 'to_square', shape: rect(700, 1010, 700, 70), approach: { x: 1100, y: 1040 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 1100, y: 1020 }, spitz_spawn: { x: 1080, y: 1009 } },
  sprites: [
    // Стремянка: верхняя ступень на (1510, 811) — низ спрайта на 170 px ниже; рисуется под Светой
    { name: 'stepladder', texture: 'prop_stepladder', pos: { x: 1510, y: 981 }, depthY: 800, scale: 0.42, flip: true },
    { name: 'sveta_tinsel', texture: 'clue_tinsel', pos: { x: 1461, y: 862 }, depthY: 801, scale: 0.49, flip: true, showIf: 'SVETA_THAWED' },
    // В замёрзшей позе подошвы на Y=504, у сидячей — на Y=389; обе опоры совпадают со ступенью.
    { name: 'sveta', texture: 'sveta_frozen', pos: { x: 1510, y: 819 }, depthY: 811,
      frozenUntil: 'SVETA_THAWED', hideIf: 'SQUARE_STAR_LIT', flip: true, ambient: 'ambient.sveta' },
    { name: 'sveta_thawed', anim: 'sveta_sit', speaker: 'sveta', texture: 'sveta_body',
      pos: { x: 1510, y: 926 }, depthY: 811, showIf: 'SQUARE_STAR_LIT', flip: true, ambient: 'ambient.sveta' },
  ],
};
export default { file: 'square_tree', spec };
