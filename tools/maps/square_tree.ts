import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Площадь: под ёлкой. Верхняя ступень стремянки (887, 651), верхушка ёлки (788, 260).
 * Света замечает пропажу на нижней ступени. К верхушке поднимается Ксюша.
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square_tree', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  depthScale: { stops: [[760, 0.82], [900, 0.94], [1060, 1]] },
  walkable: [rect(35, 760, 1850, 300)],
  blockers: [
    rect(490, 748, 545, 65), rect(794, 826, 162, 47),
    rect(392, 816, 76, 49), rect(1082, 819, 78, 50),
  ],
  hotspots: [
    { id: 'tree', shape: [{ x: 773, y: 237 }, { x: 800, y: 237 }, { x: 1005, y: 698 },
      { x: 1055, y: 792 }, { x: 476, y: 792 }, { x: 520, y: 698 }],
      approach: { x: 723, y: 872 }, facing: 'ur', cursor: 'eye' },
    { id: 'sveta', shape: rect(818, 400, 210, 387), approach: { x: 1028, y: 902 }, facing: 'ul', cursor: 'eye' },
    { id: 'sveta_tinsel', shape: rect(784, 647, 77, 62), approach: { x: 1028, y: 902 },
      facing: 'ul', cursor: 'eye', enabledIf: 'SVETA_THAWED' },
    { id: 'star_hair', shape: rect(789, 785, 93, 61), approach: { x: 1028, y: 902 }, facing: 'ul', cursor: 'eye' },
    { id: 'square_guest_woman', shape: rect(372, 522, 112, 325), approach: { x: 500, y: 890 }, facing: 'ul', cursor: 'eye' },
    { id: 'square_guest_boy', shape: rect(586, 530, 148, 281), approach: { x: 681, y: 865 }, facing: 'ul', cursor: 'eye' },
    { id: 'square_guest_man', shape: rect(1033, 484, 166, 363), approach: { x: 1208, y: 880 }, facing: 'ul', cursor: 'eye' },
    // У нижнего края справа указатель выхода остаётся доступен при любом заполнении инвентаря.
    { id: 'to_square', shape: rect(1450, 1000, 430, 80), approach: { x: 1610, y: 1020 }, facing: 'dl', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 1350, y: 905 }, spitz_spawn: { x: 1430, y: 912 },
    star_ladder_start: { x: 1008, y: 901 }, star_ladder_rung: { x: 913, y: 768 },
    star_ladder_step: { x: 887, y: 651 }, star_crown: { x: 788, y: 260 },
    star_ladder_clear: { x: 1255, y: 911 },
  },
  sprites: [
    // Жительница на площади (замороженная до полуночи)
    { name: 'square_guest_woman', texture: 'square_guest_woman', thawedTexture: 'square_guest_woman_happy',
      pos: { x: 430, y: 841 }, scale: 0.94, frozenUntil: 'MIDNIGHT' },
    // Ноги мальчика свисают с бортика, глубина соответствует переднему краю основания.
    // Мальчик на площади (замороженный до полуночи)
    { name: 'square_guest_boy', texture: 'square_guest_boy', thawedTexture: 'square_guest_boy_happy',
      pos: { x: 660, y: 807 }, depthY: 811, scale: 1.1, frozenUntil: 'MIDNIGHT' },
    // Житель на площади (замороженный до полуночи)
    { name: 'square_guest_man', texture: 'square_guest_man', thawedTexture: 'square_guest_man_happy',
      pos: { x: 1120, y: 845 }, scale: 0.96, frozenUntil: 'MIDNIGHT', flip: true },
    // Звезда на ёлке
    { name: 'tree_star', texture: 'prop_tree_star_lit', pos: { x: 788, y: 289 }, scale: 0.33, showIf: 'SQUARE_STAR_LIT' },
    // Глубина стремянки и обеих поз Светы отсчитывается по ножкам на мостовой.
    // Стремянка
    { name: 'stepladder', texture: 'prop_stepladder', pos: { x: 875, y: 865 }, depthY: 858, scale: 0.52, flip: true },
    // Улика: волос у звезды
    { name: 'star_hair', texture: 'clue_star_hair', pos: { x: 831, y: 820 }, depthY: 859, scale: 0.38 },
    // Улика: мишура на Свете
    { name: 'sveta_tinsel', texture: 'clue_tinsel', pos: { x: 818, y: 710 }, depthY: 859, scale: 0.49, flip: true, showIf: 'SVETA_THAWED' },
    // Нижняя перекладина под подошвами, край каменного бортика под сидячей позой.
    // Света (замороженная, на стремянке)
    { name: 'sveta', texture: 'sveta_frozen', thawedTexture: 'sveta_frozen',
      pos: { x: 875, y: 785 }, depthY: 860, frozenUntil: 'SVETA_THAWED',
      hideIf: 'SVETA_THAWED', flip: true },
    // Света, оттаявшая (сидит)
    { name: 'sveta_thawed', anim: 'sveta_sit', speaker: 'sveta', texture: 'sveta_body',
      pos: { x: 985, y: 810 }, depthY: 813, showIf: 'SVETA_THAWED', flip: true, ambient: 'ambient.sveta' },
  ],
};
export default { file: 'square_tree', spec };
