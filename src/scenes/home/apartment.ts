import { defineScreen, sceneObject } from '../../game/scene/define';

/*
 * Квартира Ксюши (пролог). `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 * Кликабельные зоны без своего сценария (часы, ёлка, окно, террариум) осматриваются репликой по умолчанию.
 */
export default defineScreen({
  id: 'apartment', district: 'HOME',
  background: 'bg_apartment', footsteps: 'floor', music: 'mus_town',
  depthScale: { stops: [[880, 0.89], [992, 1], [1060, 1.04]] },
  walkable: [[[40, 900], [1880, 900], [1880, 1060], [40, 1060]], [[1630, 875], [1880, 875], [1880, 920], [1630, 920]]],
  // Подлокотник и ножки дивана у края ковра; просвет для шпица справа свободен.
  blockers: [[[0, 865], [378, 867], [378, 906], [0, 940]]],
  // Опоры четырёх кадров вылезания шпица. Первая точка также используется для чиха.
  points: {
    spawn: [760, 992], spitz_spawn: [491, 950],
    sofa_spitz_hidden: [410, 885], sofa_spitz_edge: [422, 898], sofa_spitz_rug: [478, 935],
  },
  async onEnter(g) {
    if (!g.has('HOME_SPITZ_FREED')) await g.cutscene('prologue_clock');
  },
  objects: {
    // Сладости, блокнот, мандарин на столе; открытый холодильник с колбасой
    table_sweets: sceneObject({ at: [942, 725], sprite: { texture: 'prop_home_sweets' } }),
    table_notebook: sceneObject({ at: [1132, 722], scale: 0.53, sprite: { texture: 'prop_ksyusha_notebook' }, states: [{ when: 'HOME_NOTEBOOK_GOT', visible: false }] }),
    table_tangerine: sceneObject({
      at: [1040, 704], scale: 0.46, sprite: { texture: 'ITEM_TANGERINE' },
      states: [{ when: 'HOME_TANGERINE_EATEN', visible: false }, { when: { hasItem: 'ITEM_TANGERINE' }, visible: false }],
    }),
    fridge_sausage: sceneObject({
      at: [1500, 892], depthY: 864, scale: 0.39, sprite: { texture: 'prop_fridge_open' },
      states: [{ when: 'HOME_SPITZ_FREED', visible: false }, { when: { hasItem: 'ITEM_SAUSAGE' }, visible: false }],
    }),
    wall_clock: sceneObject({ at: [248, 625], click: { size: [165, 320], offset: [-0.5, 0] }, approach: { at: [82, 335], face: 'ul' }, cursor: 'eye' }),
    tree: sceneObject({ at: [610, 880], click: { size: [220, 410] }, approach: { at: [0, 70], face: 'ur' }, cursor: 'eye' }),
    window: sceneObject({ at: [835, 660], click: { size: [270, 330] }, approach: { at: [-5, 290], face: 'ur' }, cursor: 'eye' }),
    // Ксюша ждёт справа от траектории шпица, оставляя просвет и ковёр в кадре.
    sofa: sceneObject({
      at: [262, 940], click: { size: [470, 300] }, approach: { at: [348, 28], face: 'ul' }, cursor: 'hand',
      async onUse(g) {
        await g.say('ksyusha', g.has('HOME_SPITZ_FREED') ? 'home.sofa.freed.inspect' : 'home.sofa.use');
      },
      async onInspect(g) {
        await g.say('ksyusha', g.has('HOME_SPITZ_FREED') ? 'home.sofa.freed.inspect' : 'home.sofa.inspect');
      },
      onItem: {
        // Мандарин мог остаться в инвентаре старого сохранения.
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
          await g.dialog('home_intro_a');
          await g.chooseName();
          g.set('HOME_NAME_CHOSEN');
          if (g.spitzName() === 1) await g.say('spitz', 'home.name.opt1.reaction');
          if (g.spitzName() === 2) await g.say('spitz', 'home.name.opt2.reaction');
          await g.dialog('home_intro_b');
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
    terrarium: sceneObject({ at: [1150, 573], click: { size: [194, 90] }, approach: { at: [0, 377], face: 'ur' }, cursor: 'eye' }),
    fridge: sceneObject({
      at: [1442, 867], click: { size: [210, 354] }, approach: { at: [8, 83], face: 'ur' }, cursor: 'hand',
      async onUse(g) {
        if (g.has('HOME_SPITZ_FREED') || g.hasItem('ITEM_SAUSAGE')) return g.say('ksyusha', 'home.fridge.inspect');
        g.sfx('sfx_fridge');
        g.give('ITEM_SAUSAGE');
        await g.say('ksyusha', 'home.fridge.take');
      },
    }),
    door: sceneObject({
      at: [1744, 867], click: { size: [273, 434], offset: [-0.5, 0] }, approach: { at: [26, 32], face: 'ur' }, cursor: 'exit',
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
