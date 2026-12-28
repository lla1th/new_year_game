import { defineScreen, sceneObject } from '../../game/scene/define';

/*
 * Квартира Ксюши (пролог). `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 * Кликабельные зоны без своего сценария (часы, ёлка, окно, террариум) осматриваются репликой по умолчанию.
 */
export default defineScreen({
  id: 'apartment', district: 'HOME',
  background: 'bg_apartment', footsteps: 'floor', music: 'mus_home',
  depthScale: { stops: [[880, 0.89], [992, 1], [1060, 1.04]] },
  walkable: [[[40, 900], [1880, 900], [1880, 1060], [40, 1060]], [[1630, 875], [1880, 875], [1880, 920], [1630, 920]]],
  // Подлокотник и ножки дивана у края ковра; просвет для шпица справа свободен.
  blockers: [[[0, 865], [378, 867], [378, 906], [0, 940]]],
  // Опоры четырёх кадров вылезания шпица. Первая точка также используется для чиха.
  points: {
    spawn: [760, 992], spitz_spawn: [405, 942],
    sofa_spitz_hidden: [410, 885], sofa_spitz_edge: [422, 898], sofa_spitz_rug: [405, 941],
    // Где шпиц стоит перед Ксюшей (она у дивана в [610, 968]) во время знакомства.
    spitz_intro: [455, 1000],
  },
  async onEnter(g) {
    if (!g.has('HOME_SPITZ_FREED')) await g.cutscene('prologue_clock');
  },
  objects: {
    // Сладости, блокнот, мандарин на столе. Холодильник всегда закрыт (он часть фона).
    table_sweets: sceneObject({ at: [942, 725], sprite: { texture: 'prop_home_sweets' } }),
    table_notebook: sceneObject({ at: [1132, 722], scale: 0.53, sprite: { texture: 'prop_ksyusha_notebook' }, states: [{ when: 'HOME_NOTEBOOK_GOT', visible: false }] }),
    table_tangerine: sceneObject({
      at: [1040, 704], scale: 0.46, sprite: { texture: 'ITEM_TANGERINE' },
      click: { size: [58, 48], offset: [0, 4] }, approach: { at: [-10, 256], face: 'ur' }, cursor: 'hand',
      hiddenIf: 'HOME_LEFT',
      states: [{ when: 'HOME_TANGERINE_EATEN', visible: false }, { when: { hasItem: 'ITEM_TANGERINE' }, visible: false }],
      async onUse(g) {
        if (g.has('HOME_LEFT') || g.has('HOME_TANGERINE_EATEN')) return;
        g.giveOnce('ITEM_TANGERINE');
      },
      async onInspect(g) {
        if (g.has('HOME_TANGERINE_EATEN') || g.hasItem('ITEM_TANGERINE')) return;
        await g.say('ksyusha', 'item.ITEM_TANGERINE.inspect');
      },
    }),
    wall_clock: sceneObject({ at: [248, 625], click: { size: [165, 320], offset: [-0.5, 0] }, approach: { at: [82, 335], face: 'ul' }, cursor: 'eye',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[180, 372], [200, 344], [236, 332], [248, 312], [268, 328], [296, 340], [320, 376], [316, 572], [292, 604], [224, 620], [192, 600]] } }, }),
    tree: sceneObject({ at: [610, 880], click: { size: [220, 410] }, approach: { at: [0, 70], face: 'ur' }, cursor: 'eye',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[576, 472], [608, 492], [600, 524], [636, 576], [620, 584], [664, 628], [648, 636], [684, 672], [668, 684], [712, 732], [696, 772], [672, 792], [668, 864], [628, 880], [572, 876], [544, 860], [544, 788], [512, 764], [536, 724], [484, 708], [528, 656], [512, 652], [552, 604], [536, 600], [568, 524], [552, 500]] } }, }),
    window: sceneObject({ at: [835, 660], click: { size: [270, 330] }, approach: { at: [-5, 290], face: 'ur' }, cursor: 'eye',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[612, 372], [696, 348], [836, 344], [948, 372], [936, 428], [948, 600], [960, 672], [672, 668], [644, 592], [656, 476]] } }, }),
    // Ксюша ждёт справа от траектории шпица, оставляя просвет и ковёр в кадре.
    sofa: sceneObject({
      at: [262, 940], click: { size: [470, 300] }, approach: { at: [348, 28], face: 'ul' }, cursor: 'hand',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[28, 712], [40, 672], [88, 644], [168, 632], [276, 648], [352, 644], [428, 660], [448, 692], [516, 700], [560, 720], [572, 752], [556, 780], [548, 848], [516, 888], [476, 888], [188, 912], [156, 932], [124, 928], [112, 912], [36, 896]] } },
      async onUse(g) {
        await g.say('ksyusha', !g.has('HOME_SPITZ_FREED') ? 'home.sofa.use' : 'home.sofa.freed.inspect');
      },
      async onInspect(g) {
        await g.say('ksyusha', g.has('HOME_SPITZ_FREED') ? 'home.sofa.freed.inspect' : 'home.sofa.inspect');
      },
      onItem: {
        async ITEM_TANGERINE(g) {
          if (g.has('HOME_SPITZ_FREED')) return g.wrongItem();
          await g.play('spitz_sneeze');
          await g.say('spitz', 'home.sofa.tangerine.spitz');
          g.take('ITEM_TANGERINE'); g.set('HOME_TANGERINE_EATEN');
          await g.say('ksyusha', 'home.sofa.tangerine.eat');
        },
        async ITEM_SAUSAGE(g) {
          if (g.has('HOME_SPITZ_FREED')) return g.wrongItem();
          g.take('ITEM_SAUSAGE');
          await g.say('spitz', 'home.sofa.sausage', 'happy');
          await g.play('spitz_out');
          g.set('HOME_SPITZ_FREED');
          await g.say('ksyusha', 'home.sofa.surprise');
          await g.dialog('home_intro_a');
          await g.chooseName();
          g.set('HOME_NAME_CHOSEN');
          if (g.spitzName() === 1) await g.say('spitz', 'home.name.opt1.reaction');
          if (g.spitzName() === 2) await g.say('spitz', 'home.name.opt2.reaction');
          await g.dialog('home_intro_b');
          // Мандарин так и не пригодился — Ксюша съедает его сама.
          if (g.hasItem('ITEM_TANGERINE') && !g.has('HOME_TANGERINE_EATEN')) {
            g.take('ITEM_TANGERINE'); g.set('HOME_TANGERINE_EATEN');
            await g.say('ksyusha', 'home.sofa.tangerine.leftover');
          }
          g.checkpoint();
        },
      },
    }),
    table: sceneObject({
      at: [1132, 728], click: { size: [104, 83] }, approach: { at: [-102, 232], face: 'ur' }, cursor: 'hand',
      async onUse(g) {
        if (g.has('HOME_NOTEBOOK_GOT')) return g.say('ksyusha', 'home.table.inspect');
        g.set('HOME_NOTEBOOK_GOT');
        await g.notebookArrive();
        await g.say('ksyusha', 'home.table.notebook');
      },
      async onInspect(g) {
        await g.say('ksyusha', g.has('HOME_NOTEBOOK_GOT') ? 'home.table.inspect' : 'home.table.notebook.inspect');
      },
    }),
    terrarium: sceneObject({ at: [1150, 573], click: { size: [194, 90] }, approach: { at: [0, 377], face: 'ur' }, cursor: 'eye',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[1052, 528], [1084, 488], [1212, 484], [1244, 520], [1244, 564], [1068, 568]] } }, }),
    fridge: sceneObject({
      at: [1442, 867], click: { size: [210, 354] }, approach: { at: [8, 83], face: 'ur' }, cursor: 'hand',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[1336, 584], [1348, 540], [1376, 520], [1424, 508], [1476, 512], [1516, 536], [1536, 572], [1540, 828], [1524, 856], [1492, 868], [1368, 864], [1344, 848]] } },
      async onUse(g) {
        if (g.has('HOME_SPITZ_FREED') || g.hasItem('ITEM_SAUSAGE')) return g.say('ksyusha', 'home.fridge.inspect');
        g.sfx('sfx_fridge');
        g.give('ITEM_SAUSAGE');
        await g.say('ksyusha', 'home.fridge.take');
      },
    }),
    door: sceneObject({
      at: [1744, 867], click: { size: [337, 546], offset: [-0.5, 25] }, approach: { at: [26, 32], face: 'ur' }, cursor: 'exit',
      exit: { to: { district: 'HOME', screen: 'street' }, side: 'right', when: g => g.has('HOME_SPITZ_FREED') && g.has('HOME_NOTEBOOK_GOT') },
      async onUse(g) {
        if (!g.has('HOME_SPITZ_FREED')) return g.say('ksyusha', 'home.door.locked');
        if (!g.has('HOME_NOTEBOOK_GOT')) return g.say('ksyusha', 'home.door.notebook');
        g.set('HOME_LEFT');
        await g.goto('HOME', 'street');
      },
    }),
  },
});
