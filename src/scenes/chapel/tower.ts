import { defineScreen, rect, sceneObject } from '../../game/scene/define';
import { FINALE_CLOCK } from '../../game/levels/finale';
import type { ScreenGame } from '../../game/scene/types';
import { cageEpisode } from './steps';

/*
 * Часовая башня, второй этаж: механизм, шкафчик, щель и клетка. Эпизод за шпица (P-CAGE) ищет зоны, точки и спрайты
 * по этим именам — не переименовывать. Объекты идут в порядке старой разметки зон: при наложении клика побеждает более поздний.
 */

const CAGED = [{ when: 'CAGE_DONE', visible: false }, { when: { not: 'CHAPEL_CAGED' }, visible: false }] as const;
const CAGE_ONLY = { enabledIf: 'CHAPEL_CAGED', hiddenIf: 'CAGE_DONE' } as const;
const clockRunning = (g: ScreenGame) => g.say('ksyusha', 'tower.mechanism.running');
const NEAR_CAGE: [number, number] = [863, 966];

export default defineScreen({
  id: 'tower', district: 'CHAPEL',
  background: 'bg_tower_mechanism', footsteps: 'floor', music: 'mus_town',
  depthScale: { stops: [[810, 0.72], [930, 0.82], [1060, 0.88]] },
  walkable: [rect(100, 870, 1700, 190), rect(125, 800, 205, 88)],
  blockers: [rect(1590, 830, 230, 56)],
  points: {
    spawn: [320, 920], spitz_spawn: [400, 960], cage_exit: [976, 935],
    cage_hook: [648, 151], cage_suspended: [648, 645], cage_lowered: [648, 815], cage_jammed: [657, 827],
    cage_settled: [648, 938], cage_rebound: [648, 930], cage_release_stand: [641, 910], cage_bolt: [705, 751],
    cage_threshold: [746, 920], cage_box_target: [805, 946], cage_box_top: [811, 754], cage_box_foot: NEAR_CAGE,
    cage_stopper_released: [720, 770], cage_twins_run: [852, 610], cage_twins_exit: [946, 660],
  },
  async onEnter(g) {
    if (g.has('CHAPEL_CAGED') && !g.has('CAGE_DONE')) await cageEpisode(g);
  },
  objects: {
    // Слои без клика. До падения клетка висит на крюке, после освобождения — открытая на полу.
    cage_hung: sceneObject({ at: [648, 645], scale: 0.78, sprite: { texture: 'prop_tower_cage_closed' }, states: [{ when: 'CHAPEL_CAGED', visible: false }] }),
    cabinet_open: sceneObject({ at: [1825, 785], depthY: 820, scale: 0.97, sprite: { texture: 'prop_tower_cabinet_open' }, states: [{ when: { not: 'TOWER_CABINET_OPEN' }, visible: false }] }),
    cabinet_loupe: sceneObject({
      at: [1754, 633], depthY: 821, scale: 0.49, sprite: { texture: 'ITEM_LOUPE' },
      states: [{ when: { hasItem: 'ITEM_LOUPE' }, visible: false }, { when: { not: 'TOWER_CABINET_OPEN' }, visible: false }],
    }),
    gap_fur: sceneObject({ at: [798, 780], scale: 0.19, sprite: { texture: 'clue_fur' }, states: [{ when: { not: 'TOWER_GAP_SEEN' }, visible: false }] }),
    // Задние прутья → Ксюша внутри → передние прутья; близнецы цепляются за золотой обод у дверцы.
    cage_back: sceneObject({ at: [648, 938], depthY: 500, scale: 0.78, sprite: { texture: 'prop_tower_cage_back' }, states: [...CAGED] }),
    cage_reaction: sceneObject({
      at: [648, 932], depthY: 880, scale: 0.82, sprite: { texture: 'ksyusha_cage_react' },
      states: [{ when: 'CHAPEL_CAGE_INTRO_SEEN', visible: false }, { when: { not: 'CHAPEL_CAGED' }, visible: false }],
    }),
    ksyusha_caged: sceneObject({ at: [650, 875], depthY: 880, scale: 0.82, sprite: { texture: 'ksyusha_caged', anim: 'ksyusha_caged', speaker: 'ksyusha' }, states: [...CAGED] }),
    cage_front: sceneObject({ at: [648, 938], depthY: 890, scale: 0.78, sprite: { texture: 'prop_tower_cage_front' }, states: [...CAGED] }),
    tik_cage: sceneObject({ at: [597, 635], depthY: 940, scale: 0.72, sprite: { texture: 'tik', anim: 'tik_shelf', speaker: 'tik', ambient: 'ambient.tik_shelf' }, states: [...CAGED] }),
    tak_cage: sceneObject({ at: [703, 647], depthY: 941, scale: 0.76, sprite: { texture: 'tak', anim: 'tak_shelf', speaker: 'tak', ambient: 'ambient.tak_shelf' }, states: [...CAGED] }),
    box_l: sceneObject({ at: [1015, 979], sprite: { texture: 'prop_box_l' }, states: [...CAGED] }),
    // Сова-бабушка вяжет на правой полке
    owl: sceneObject({ at: [1567, 640], scale: 0.82, sprite: { texture: 'owl_body', anim: 'owl_knit', ambient: 'ambient.owl_knit' }, flip: true }),

    mechanism: sceneObject({
      at: [1225, 622], click: { size: [611, 469], offset: [-34, -51] }, approach: { at: [-68, 209], face: 'ur' }, cursor: 'eye',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[916, 300], [940, 136], [1004, 104], [1064, 84], [1208, 84], [1328, 104], [1412, 188], [1460, 288], [1500, 336], [1528, 432], [1468, 504], [1428, 584], [1092, 584], [976, 528], [920, 420]] } },
      async onUse(g) {
        if (g.has('MIDNIGHT')) await clockRunning(g);
        else if (g.has('CAVE_DONE')) await g.run(FINALE_CLOCK);
        else await g.say('ksyusha', 'tower.mechanism.empty');
      },
      async onInspect(g) {
        if (g.has('MIDNIGHT')) await clockRunning(g);
        else await g.say('ksyusha', g.has('CAVE_DONE') ? 'tower.mechanism.ready' : 'chapel.mechanism.inspect');
      },
    }),
    cabinet: sceneObject({
      at: [1750, 820], click: { size: [260, 440] }, approach: { at: [-50, 110], face: 'ur' }, cursor: 'gear',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[1708, 796], [1704, 408], [1744, 384], [1828, 384], [1860, 416], [1860, 792], [1820, 820], [1740, 808]] } },
      async onUse(g) {
        if (g.has('TOWER_CABINET_OPEN')) return g.say('ksyusha', 'tower.cabinet.open');
        if (!await g.openPuzzle('P-GEARS')) return;
        g.set('TOWER_CABINET_OPEN');
        await g.dialog('tower_cabinet');
        g.give('ITEM_LOUPE');
        g.checkpoint();
      },
    }),
    gap: sceneObject({
      at: [785, 840], click: { size: [130, 110] }, approach: { at: [5, 60], face: 'ur' }, cursor: 'eye',
      onUse: g => g.say('ksyusha', 'tower.gap.use'),
      onItem: {
        async ITEM_LOUPE(g) {
          g.set('TOWER_GAP_SEEN');
          if (!g.hasClue('CLUE_GAP_FUR')) { g.clue('CLUE_GAP_FUR'); g.checkpoint(); }
          await g.say('ksyusha', 'tower.gap.hair');
        },
      },
    }),
    to_chapel: sceneObject({
      at: [190, 820], click: { size: [300, 440] }, approach: { at: [50, 60], face: 'ul' }, cursor: 'exit',
      exit: { to: { district: 'CHAPEL', screen: 'chapel' }, side: 'left' },
    }),
    cage: sceneObject({
      at: [648, 646], click: { size: [322, 480] }, approach: { at: [252, 289], face: 'ul' }, cursor: 'eye', hiddenIf: 'CHAPEL_CAGED',
      highlight: { mode: 'glow', with: ['cage_hung', 'cage_open', 'cage_back', 'cage_front'] },
      onUse: g => g.say('ksyusha', 'chapel.cage.inspect'),
    }),
    cage_open: sceneObject({
      at: [689, 959], depthY: 920, scale: 0.78, sprite: { texture: 'prop_golden_cage_open' }, states: [{ when: { not: 'CAGE_DONE' }, visible: false }],
      click: { size: [210, 302], offset: [-74, -26] }, approach: { at: [174, 7], face: 'ul' }, cursor: 'eye', enabledIf: 'CAGE_DONE',
      onUse: g => g.say('ksyusha', 'chapel.cage.after'),
    }),
    cage_tinsel: sceneObject({
      at: [635, 585], depthY: 646, scale: 0.48, sprite: { texture: 'clue_tinsel' }, states: [{ when: 'CHAPEL_CAGED', visible: false }],
      click: { size: [70, 60], offset: [12, 9] }, approach: { at: [175, 442], face: 'ul' }, cursor: 'eye', hiddenIf: 'CHAPEL_CAGED',
      async onUse(g) {
        if (!g.hasClue('CLUE_CAGE_TINSEL')) { g.clue('CLUE_CAGE_TINSEL'); g.checkpoint(); }
        await g.say('ksyusha', 'chapel.cage_tinsel.inspect');
      },
    }),
    cage_latch: sceneObject({
      at: [624, 933], click: { size: [267, 290], offset: [-0.5, 0] }, approach: { at: [239, 33], face: 'ul' }, cursor: 'sniff', ...CAGE_ONLY,
      highlight: { mode: 'glow', with: ['cage_front'] },
      onUse: cageEpisode,
    }),
    stopper: sceneObject({
      at: [718, 758], depthY: 942, scale: 0.72, sprite: { texture: 'prop_stopper' }, states: [...CAGED],
      click: { size: [78, 71], offset: [-4, 4] }, approach: { at: [145, 208], face: 'ul' }, cursor: 'hand', ...CAGE_ONLY,
    }),
    twins: sceneObject({
      at: [651, 657], click: { size: [201, 111], offset: [-0.5, 0] }, approach: { at: [212, 309], face: 'ul' }, cursor: 'bark', ...CAGE_ONLY,
      highlight: { mode: 'glow', with: ['tik_cage', 'tak_cage'] },
    }),
    box_step: sceneObject({
      at: [1015, 978], click: { size: [114, 204] }, approach: { at: [95, 20], face: 'ul' }, cursor: 'hand', ...CAGE_ONLY,
      highlight: { mode: 'glow', with: ['box_l'] },
    }),
    box_climb: sceneObject({
      at: [805, 946], click: { size: [112, 201] }, approach: { at: [58, 20], face: 'ul' }, cursor: 'hand', ...CAGE_ONLY,
      highlight: { mode: 'glow', with: ['box_l'] },
    }),
  },
});
