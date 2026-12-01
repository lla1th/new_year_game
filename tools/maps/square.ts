import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Центральная площадь — хаб (`docs/WORLD_MAP.md` §3 (3)). Панорама 3840×1080: `bg_square_t23.png`,
 * после полуночи — `bg_square_midnight_t23.png`, передний план `fg_square_t23.png`.
 * Ёлка (со Светой), ворота и сани открываются отдельными экранами: `square_tree`, `square_gate`, `square_sleigh`.
 * Возвращение с них — в точку `spawn_from_<экран>` (ту, откуда Ксюша ушла).
 * Опоры (ART_BIBLE T23, таблица «Площадь»): Снеговик (716, 867), Света у ёлки (2260, 816), Пингвин на лавке (2872, 698),
 * Ворона на фонаре (3010, 467), створки ворот (3549, 725), звезда (2017, 76). Все координаты — на всей панораме.
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square', pixelArt: false, width: 3840, footsteps: 'snow', music: 'mus_town',
  backgroundIf: { flag: 'MIDNIGHT', key: 'bg_square_midnight' },
  // Переулок к фабрике уходит вглубь: у входа в него Ксюша и шпиц 100%, в глубине 35% (таблица T23: 100% → 67% → 49% → 35%)
  depthScale: {
    stops: [[620, 0.35], [690, 0.49], [800, 1]],
    zone: [{ x: 780, y: 600 }, { x: 940, y: 600 }, { x: 1100, y: 730 }, { x: 1100, y: 800 }, { x: 640, y: 800 }, { x: 640, y: 730 }],
  },
  walkable: [
    rect(40, 730, 3760, 330),
    // переулок к фабрике (вглубь у витрины слева)
    [{ x: 780, y: 600 }, { x: 940, y: 600 }, { x: 1100, y: 730 }, { x: 640, y: 730 }],
    // проход под аркой башни (к Часовне)
    [{ x: 3190, y: 640 }, { x: 3350, y: 640 }, { x: 3440, y: 730 }, { x: 3120, y: 730 }],
  ],
  hotspots: [
    { id: 'tree', shape: rect(1790, 100, 480, 640), approach: { x: 2020, y: 800 }, facing: 'ur', cursor: 'eye' },
    { id: 'sveta', shape: rect(2180, 560, 160, 270), approach: { x: 2330, y: 900 }, facing: 'ul', cursor: 'eye' },
    { id: 'snowman', shape: rect(620, 640, 220, 240), approach: { x: 780, y: 950 }, facing: 'ul', cursor: 'talk' },
    { id: 'penguin', shape: rect(2790, 520, 200, 190), approach: { x: 2880, y: 790 }, facing: 'ur', cursor: 'talk' },
    { id: 'crow', shape: rect(2960, 380, 100, 120), approach: { x: 3060, y: 790 }, facing: 'ur', cursor: 'talk' },
    { id: 'bench', shape: rect(110, 690, 200, 130), approach: { x: 220, y: 880 }, facing: 'ur', cursor: 'hand' },
    { id: 'to_chapel', shape: rect(3180, 520, 170, 200), approach: { x: 3265, y: 760 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_factory', shape: rect(790, 560, 160, 120), approach: { x: 900, y: 700 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_home', shape: rect(0, 700, 90, 330), approach: { x: 110, y: 860 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_fair', shape: rect(3760, 700, 80, 300), approach: { x: 3720, y: 860 }, facing: 'ur', cursor: 'exit' },
    { id: 'gate', shape: rect(3390, 480, 260, 260), approach: { x: 3500, y: 790 }, facing: 'ur', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 300, y: 900 }, spitz_spawn: { x: 380, y: 940 },
    spawn_from_tree: { x: 2020, y: 800 }, spitz_from_tree: { x: 1950, y: 840 },
    spawn_from_gate: { x: 3500, y: 790 }, spitz_from_gate: { x: 3430, y: 830 },
    spawn_from_sleigh: { x: 900, y: 790 }, spitz_from_sleigh: { x: 840, y: 830 },
  },
  sprites: [
    { name: 'sveta', texture: 'sveta_body', pos: { x: 2260, y: 816 }, depthY: 816, scale: 0.72, frozenUntil: 'SVETA_THAWED', flip: true, ambient: 'ambient.sveta' },
    { name: 'snowman', anim: 'snowman_sweep', ambient: 'ambient.snowman_sweep', canTurn: true, texture: 'snowman_body', pos: { x: 716, y: 867 }, depthY: 867, scale: 1.02, hideIf: 'FAIR_SNOWMAN_NOSE' },
    { name: 'snowman_cork', anim: 'snowman_cork_admire', ambient: 'ambient.snowman_cork_admire', canTurn: true, speaker: 'snowman', texture: 'snowman_body', pos: { x: 724, y: 866 }, depthY: 866, scale: 1.02, showIf: 'FAIR_SNOWMAN_NOSE' },
    { name: 'penguin', anim: 'penguin_sort', ambient: 'ambient.penguin_sort', canTurn: true, texture: 'penguin_body', pos: { x: 2872, y: 698 }, depthY: 698, scale: 0.94, flip: true },
    { name: 'crow', anim: 'crow_shout', ambient: 'ambient.crow_shout', canTurn: true, texture: 'crow_body', pos: { x: 3010, y: 467 }, depthY: 467, scale: 0.93, flip: true },
    { name: 'gate_closed', texture: 'prop_town_gate_closed', pos: { x: 3549, y: 725 }, depthY: 725, scale: 0.46, hideIf: 'GATES_OPEN' },
    { name: 'gate_open', texture: 'prop_town_gate_open', pos: { x: 3549, y: 725 }, depthY: 725, scale: 0.46, showIf: 'GATES_OPEN' },
    // центр звезды (2017, 76), 40% → низ спрайта (высота 174 px) на 35 px ниже центра; в полуночной панораме звезда уже нарисована
    { name: 'tree_star', texture: 'prop_tree_star_lit', pos: { x: 2017, y: 111 }, depthY: 111, scale: 0.4, showIf: 'SQUARE_STAR_LIT', hideIf: 'MIDNIGHT' },
  ],
};
export default { file: 'square', spec };
