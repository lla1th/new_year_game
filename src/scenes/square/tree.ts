import { defineScreen, sceneObject, rect } from '../../game/scene/define';
import { encounter } from '../town';
import { FINALE_TREE } from '../../game/levels/finale';
import { HANG_STAR, SVETA_STAR_STORY, SVETA_STORY } from '../../game/levels/squareSteps';
import type { Pt, ScreenGame } from '../../game/scene/types';

/*
 * Под ёлкой: Света замерла у левого края бортика (ART_BIBLE T23, «Под ёлкой»).
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`; фигуры клика ёлки и Светы заданы вершинами.
 */

async function inspectStarHair(g: ScreenGame): Promise<void> {
  await g.say('ksyusha', g.has('EXPRESS_SOLVED') ? 'square.star_hair.solved' : 'square.star_hair.inspect');
  if (!g.hasClue('CLUE_STAR_HAIR')) {
    g.clue('CLUE_STAR_HAIR');
    if (!g.has('EXPRESS_SOLVED')) await encounter(g, 'SQUARE_TOWN_HAIR');
    else g.checkpoint();
  }
}

const guest = (name: 'woman' | 'boy' | 'man') => async (g: ScreenGame) => {
  await g.say('ksyusha', g.has('MIDNIGHT') ? `square.guests.${name}.happy` : `square.guests.${name}`);
};

const finaleKsyusha: Pt = [813, 991];
const finaleSpitz: Pt = [662, 1034];

export default defineScreen({
  id: 'tree', district: 'SQUARE',
  background: 'bg_square_tree', footsteps: 'snow', music: 'mus_square',
  depthScale: { stops: [[760, 0.82], [900, 0.94], [1060, 1]] },
  walkable: [rect(35, 760, 1850, 300), [[1130, 565], [1235, 565], [1421, 757], [1080, 780]]],
  blockers: [rect(490, 748, 545, 65), rect(794, 826, 162, 47), rect(453, 811, 62, 42), rect(1055, 765, 70, 42),
    rect(98, 750, 94, 42), rect(246, 750, 64, 42)],
  points: {
    contact_vara: [145, 775], contact_sveta_thawed: [537, 854],
    spawn: [1640, 975], spitz_spawn: [1470, 1010],
    finale_ksyusha: finaleKsyusha, finale_spitz: finaleSpitz,
    star_ladder_start: [925, 890], star_ladder_foot: [912, 889], star_ladder_lower: [864, 787],
    star_ladder_rung: [873, 742], star_ladder_step: [896, 649], star_mount: [788, 277], star_ladder_clear: [1255, 911],
    pryanya_sleigh_arrival: [2150, 940], pryanya_sleigh_impact: [1556, 828], pryanya_sleigh_landing: [1765, 928],
  },
  arrivals: {
    tower: { ksyusha: finaleKsyusha, spitz: finaleSpitz },
    square: { ksyusha: [1650, 980], spitz: [1490, 995] },
    sleigh: { ksyusha: [845, 965], spitz: [687, 1034] },
  },
  async onEnter(g) {
    if (g.has('MIDNIGHT')) {
      if (!g.has('GAME_COMPLETED')) await g.run(FINALE_TREE);
      return;
    }
    // Удар о фонарь показал ролик pryanya_ride из переулка: здесь уже последствия — сани на боку, Пряня в снегу.
    if (!g.has('FACTORY_SLEIGH_DEPARTED') || g.has('FACTORY_PRYANYA_RODE')) return;
    g.set('FACTORY_PRYANYA_RODE');
    g.checkpoint();
  },
  objects: {
    // Фонарь у саней: основание не пускает под лампу
    sleigh_lamp: sceneObject({ at: [1332, 808], scale: 0.48, sprite: { texture: 'prop_sleigh_streetlamp' }, blocker: { size: [56, 23], offset: [0, 10] } }),
    // Переход на ярмарку раньше жителей: при наложении клика побеждает более поздний объект (как раньше)
    to_fair: sceneObject({
      at: [1214, 634], approach: { at: [26, 94], face: 'ul' }, cursor: 'exit',
      click: { absolute: true, shape: [[1094, 737], [1100, 495], [1140, 450], [1270, 450], [1304, 494], [1396, 737]] },
      exit: { to: { district: 'FAIR' }, side: 'up' },
    }),
    square_guest_woman: sceneObject({
      at: [278, 774], scale: 0.88, sprite: { texture: 'square_guest_woman' }, frozen: { until: 'MIDNIGHT', thawed: 'square_guest_woman_happy' },
      click: { size: [80, 247], offset: [0, 2] }, approach: { at: [115, 116], face: 'ul' }, cursor: 'eye',
      onUse: guest('woman'), onInspect: guest('woman'),
    }),
    vara: sceneObject({
      at: [145, 775], scale: 0.88,
      sprite: { texture: 'square_vara', speaker: 'vara', ambient: 'ambient.vara' },
      click: { size: [158, 300] }, approach: { at: [115, 150], face: 'ul' }, cursor: 'talk',
      async onUse(g) {
        if (g.has('MIDNIGHT')) return g.dialog('square_vara_midnight');
        await g.cutscene('vara_taps_neighbor');
        await g.dialog('square_vara');
      },
    }),
    square_guest_boy: sceneObject({
      at: [1756, 707], depthY: 697, scale: 0.72, flip: true, sprite: { texture: 'square_guest_boy' }, frozen: { until: 'MIDNIGHT', thawed: 'square_guest_boy_happy' },
      click: { size: [103, 183], offset: [-0.5, 2] }, approach: { at: [96, 156], face: 'ur' }, cursor: 'eye',
      onUse: guest('boy'), onInspect: guest('boy'),
    }),
    square_guest_man: sceneObject({
      at: [1090, 790], scale: 0.83, flip: true, sprite: { texture: 'square_guest_man' }, frozen: { until: 'MIDNIGHT', thawed: 'square_guest_man_happy' },
      click: { size: [154, 323], offset: [-21, 2] }, approach: { at: [123, 92], face: 'ul' }, cursor: 'eye',
      onUse: guest('man'), onInspect: guest('man'),
    }),
    sleigh_wreck: sceneObject({
      at: [1566, 830], depthY: 807, scale: 0.54, sprite: { texture: 'prop_nika_sleigh_wreck' },
      states: [{ when: { not: 'FACTORY_PRYANYA_RODE' }, visible: false }],
      click: { size: [405, 190], offset: [-48.5, 4] }, approach: { at: [-76, 70], face: 'ur' }, cursor: 'eye', enabledIf: 'FACTORY_PRYANYA_RODE',
      onUse: g => g.say('ksyusha', 'square.sleigh_wreck.inspect'),
    }),
    pryanya_after_ride: sceneObject({
      at: [1765, 928], scale: 0.36, flip: true,
      sprite: { texture: 'pryanya_ready_idle', anim: 'pryanya_ready', speaker: 'pryanya', ambient: 'ambient.pryanya_after_ride' },
      states: [{ when: 'MIDNIGHT', visible: false }, { when: { not: 'FACTORY_PRYANYA_RODE' }, visible: false }],
      click: { size: [68, 109], offset: [0, 5] }, approach: { at: [-107, 26], face: 'ur' }, cursor: 'talk',
      enabledIf: 'FACTORY_PRYANYA_RODE', hiddenIf: 'MIDNIGHT',
      onUse: g => g.say('pryanya', 'square.pryanya_after_ride.talk'),
    }),
    // Ёлка раньше Светы и улик: при наложении клика побеждает более поздний объект (как раньше)
    tree: sceneObject({
      at: [766, 792], click: { shape: [[7, -555], [34, -555], [239, -94], [289, 0], [-290, 0], [-246, -94]] },
      approach: { at: [-43, 80], face: 'ur' }, cursor: 'eye',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[788, 260], [812, 308], [840, 352], [856, 392], [876, 424], [896, 456], [912, 496], [928, 536], [952, 588], [976, 636], [980, 664], [1028, 696], [1032, 744], [1080, 768], [1072, 788], [856, 796], [704, 800], [604, 800], [464, 776], [460, 764], [508, 748], [516, 704], [552, 688], [584, 668], [612, 624], [656, 532], [684, 484], [692, 436], [720, 400], [740, 368], [756, 340], [780, 296]] } },
      async onUse(g) { await g.say('ksyusha', g.has('SQUARE_STAR_LIT') ? 'square.tree.lit' : 'square.tree.inspect'); },
      async onInspect(g) { await g.say('ksyusha', g.has('SQUARE_STAR_LIT') ? 'square.tree.lit' : 'square.tree.inspect'); },
      onItem: {
        async ITEM_STAR(g) {
          if (g.has('SQUARE_STAR_LIT')) return g.wrongItem();
          await g.run(HANG_STAR);
        },
      },
    }),
    tree_star: sceneObject({ at: [788, 289], scale: 0.33, sprite: { texture: 'prop_tree_star_lit' }, states: [{ when: { not: 'SQUARE_STAR_LIT' }, visible: false }] }),
    // Высокая стремянка вырезана из последнего кадра ролика «Звезда на ёлке» (t09) — стоит там же, в масштабе 1.
    stepladder: sceneObject({ at: [733.5, 859], depthY: 858, scale: 1, flip: false, sprite: { texture: 'prop_stepladder' } }),
    star_hair: sceneObject({
      at: [831, 820], depthY: 859, scale: 0.38, sprite: { texture: 'clue_star_hair' },
      click: { size: [93, 61], offset: [4.5, 26] }, approach: { at: [197, 82], face: 'ul' }, cursor: 'eye',
      onInspect: inspectStarHair,
    }),
    sveta_tinsel: sceneObject({
      at: [818, 710], depthY: 859, scale: 0.49, flip: true, sprite: { texture: 'clue_tinsel' },
      states: [{ when: { not: 'SVETA_THAWED' }, visible: false }],
      click: { size: [77, 62], offset: [4.5, -1] }, approach: { at: [210, 192], face: 'ul' }, cursor: 'eye', enabledIf: 'SVETA_THAWED',
      onUse: g => g.say('ksyusha', 'square.sveta_tinsel.inspect'),
    }),
    // После оттаивания Света садится на ящик рядом с ёлкой.
    sveta_seat: sceneObject({
      at: [604, 832], scale: 1.3, sprite: { texture: 'prop_box_s' },
      blocker: { size: [116, 28], offset: [0, 3] },
    }),
    // Зона осмотра покрывает стоячую и сидячую позы Светы.
    sveta: sceneObject({
      at: [484, 839], scale: 0.68, sprite: { texture: 'sveta_frozen' }, frozen: { until: 'SVETA_THAWED', thawed: 'sveta_frozen' }, states: [{ when: 'SVETA_THAWED', visible: false }],
      click: { shape: [[-60, -340], [86, -340], [148, -289], [148, -89], [83, 12], [-88, 12], [-88, -255]] },
      approach: { at: [-155, 70], face: 'ur' }, cursor: 'eye',
      highlight: { mode: 'glow', with: ['sveta_thawed'] },
      async onUse(g) { await talkSveta(g); },
      async onInspect(g) { await talkSveta(g); },
      onItem: {
        async ITEM_STAR(g) {
          if (g.has('SVETA_THAWED') && g.has('SQUARE_STAR_LIT')) return g.wrongItem();
          await g.run(HANG_STAR);
        },
      },
    }),
    sveta_thawed: sceneObject({
      at: [583, 858], depthY: 853, scale: 0.9, flip: true,
      sprite: { texture: 'sveta_body', anim: 'sveta_sit', speaker: 'sveta', ambient: 'ambient.sveta' },
      states: [{ when: { not: 'SVETA_THAWED' }, visible: false }],
    }),
    nika: sceneObject({
      at: [976, 905], scale: 0.9, flip: true,
      sprite: { texture: 'nika_body' },
      states: [{ when: { not: 'MIDNIGHT' }, visible: false }],
    }),
    lekha: sceneObject({
      at: [1240, 942], scale: 0.9, flip: true,
      sprite: { texture: 'lekha_detective_still', anim: 'lekha_detective' },
      states: [{ when: { not: 'MIDNIGHT' }, visible: false }],
    }),
    snail: sceneObject({
      at: [340, 963], scale: 0.86, flip: true,
      sprite: { texture: 'snail_body' },
      states: [{ when: { not: 'MIDNIGHT' }, visible: false }],
    }),
    vasilisa: sceneObject({
      at: [1138, 1002], scale: 0.65, flip: true,
      sprite: { texture: 'vasilisa_idle', anim: 'vasilisa' },
      states: [{ when: { not: 'MIDNIGHT' }, visible: false }],
    }),
    pryanya_celebrates: sceneObject({
      at: [1390, 988], scale: 0.36, flip: true,
      sprite: { texture: 'pryanya_ready_idle', anim: 'pryanya_ready' },
      states: [{ when: { not: 'MIDNIGHT' }, visible: false }],
    }),
    to_square: sceneObject({
      at: [1665, 1080], approach: { at: [-55, -60], face: 'dl' }, cursor: 'exit',
      click: { absolute: true, shape: [[1450, 1080], [1470, 990], [1570, 948], [1920, 948], [1920, 1080]] },
      exit: { to: { district: 'SQUARE', screen: 'square' }, side: 'down' },
    }),
  },
});

async function talkSveta(g: ScreenGame): Promise<void> {
  if (!g.has('SVETA_THAWED')) return g.say('ksyusha', 'square.sveta.frozen');
  if (g.has('CAVE_DONE')) return g.say('sveta', 'square.sveta.vasilisa_found');
  if (g.has('DEDUCED')) return g.say('sveta', 'square.sveta.vasilisa_trail');
  if (g.hasClue('CLUE_SVETA')) return g.say('sveta', 'square.sveta.star_lit');
  await g.run(g.has('SQUARE_STAR_LIT') ? SVETA_STAR_STORY : SVETA_STORY);
}
