import { defineScreen, sceneObject } from '../../game/scene/define';
import { collectGift } from './gifts';
import { FACTORY_TICKET, factoryStarted } from './steps';

/*
 * Двор фабрики — первый экран района, между переулком с санями и цехом.
 * Пока картинка 48.7 не нарисована, фон временный: фабрика из `bg_square_sleigh` крупным планом
 * (вырезка 1060×596 от точки (770, 105)). С новым фоном точки и зоны надо переставить.
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 */
export default defineScreen({
  id: 'yard', district: 'FACTORY',
  background: 'bg_factory_yard', footsteps: 'snow', music: 'mus_factory',
  depthScale: { stops: [[725, 0.55], [850, 0.8], [1060, 1.05]] },
  walkable: [[[60, 1060], [60, 960], [420, 850], [760, 725], [1000, 725], [960, 800], [1020, 900], [1080, 1010], [1860, 1050], [1860, 1060]]],
  points: { spawn: [420, 960], spitz_spawn: [530, 990], hall_door: [900, 740] },
  arrivals: {
    sleigh: { ksyusha: [240, 980], spitz: [260, 1020] },
    hall: { ksyusha: [890, 760], spitz: [820, 790] },
  },
  async onEnter(g) {
    if (!factoryStarted(g)) {
      // Беда слышна ещё с улицы; дальше — разговор в цехе (`factory_arrival`), он и взводит FACTORY_INTRO.
      await g.say('konditer', 'factory.yard.shout', 'scared');
      await g.cutscene('factory_papers');
      await g.dialog('factory_yard_shout');
      await g.walkTo('hall_door');
      return g.goto('FACTORY', 'hall');
    }
    if (g.has('FACTORY_DONE') && !g.has('FACTORY_PRYANYA_RODE') && !g.has('MIDNIGHT')) await g.say('pryanya', 'factory.pryanya_waits.hurry', 'happy');
  },
  objects: {
    chimneys: sceneObject({
      at: [1130, 210], approach: { at: [-190, 550], face: 'ur' }, cursor: 'eye',
      click: { absolute: true, shape: [[1066, 0], [1194, 0], [1200, 262], [1066, 230]] },
      onInspect: g => g.say('ksyusha', g.has('FACTORY_VALVE_ON') ? 'factory.chimneys.smoke' : 'factory.chimneys.cold'),
    }),
    sign: sceneObject({
      at: [984, 360], approach: { at: [-90, 420], face: 'ur' }, cursor: 'eye',
      click: { absolute: true, shape: [[820, 500], [840, 440], [900, 400], [984, 372], [1070, 400], [1140, 450], [1160, 500], [984, 440]] },
    }),
    to_hall: sceneObject({
      at: [990, 705], approach: { at: [-90, 35], face: 'ur' }, cursor: 'exit',
      click: { absolute: true, shape: [[876, 705], [880, 580], [920, 510], [984, 480], [1060, 505], [1110, 580], [1130, 705]] },
      exit: { to: { district: 'FACTORY', screen: 'hall' }, side: 'up' },
    }),
    // Звёздочка упала в снег у каменного столбика.
    gift_star: sceneObject({
      at: [1110, 1000], scale: 0.28, sprite: { texture: 'ITEM_GIFT_STAR' },
      states: [{ when: { not: 'FACTORY_PRYANYA_HEARD' }, visible: false }, { when: 'FAIR_GIFT_STAR_GONE', visible: false }],
      enabledIf: 'FACTORY_PRYANYA_HEARD', hiddenIf: 'FAIR_GIFT_STAR_GONE',
      click: { size: [90, 90], offset: [0, 5] }, approach: { at: [-90, 30], face: 'ur' }, cursor: 'hand',
      onUse: g => collectGift(g, 'ITEM_GIFT_STAR', 'factory.gift_star.take'),
    }),
    // Цех заработал — Пряня ждёт обещанную поездку на фоне горящих окон.
    pryanya_waits: sceneObject({
      at: [600, 905], scale: 0.34,
      sprite: { texture: 'pryanya_ready_idle', anim: 'pryanya_ready', speaker: 'pryanya', ambient: 'ambient.pryanya_waits' },
      states: [{ when: 'FACTORY_PRYANYA_RODE', visible: false }, { when: { not: 'FACTORY_DONE' }, visible: false }],
      click: { size: [80, 110], offset: [0, 5] }, approach: { at: [130, 25], face: 'ul' }, cursor: 'talk',
      enabledIf: 'FACTORY_DONE', hiddenIf: 'FACTORY_PRYANYA_RODE',
      onInspect: g => g.say('ksyusha', 'factory.pryanya_waits.inspect'),
      async onUse(g) {
        if (g.has('MIDNIGHT')) return g.say('pryanya', 'factory.pryanya_waits.midnight');
        await g.say('pryanya', 'factory.pryanya_waits.go', 'happy');
        await g.goto('SQUARE', 'sleigh');   // поездка — в переулке (`square/sleigh.ts`)
      },
    }),
    // После поездки Кондитер впервые вышел подышать — без бумаг.
    konditer_out: sceneObject({
      at: [600, 900], scale: 0.97,
      sprite: { texture: 'konditer_body', anim: 'konditer_calm', speaker: 'konditer', canTurn: true, ambient: 'ambient.konditer_out' },
      states: [{ when: { not: 'FACTORY_PRYANYA_RODE' }, visible: false }],
      click: { size: [165, 320], offset: [0, 4] }, approach: { at: [160, 35], face: 'ul' }, cursor: 'talk',
      enabledIf: 'FACTORY_PRYANYA_RODE',
      onInspect: g => g.say('ksyusha', 'factory.konditer_out.inspect'),
      async onUse(g) {
        if (g.has('MIDNIGHT')) return g.say('konditer', 'factory.konditer_out.midnight', 'happy');
        await g.run(FACTORY_TICKET);
        await g.dialog('factory_konditer_yard');
      },
      onItem: { ITEM_COCOA: g => g.say('konditer', 'factory.konditer_calm.cocoa_done') },
    }),
    to_alley: sceneObject({
      at: [100, 1060], approach: { at: [60, -70], face: 'dl' }, cursor: 'exit',
      click: { absolute: true, shape: [[0, 900], [190, 900], [230, 1080], [0, 1080]] },
      // В переулке с санями начинается поездка Пряни, если пора (`square/sleigh.ts`).
      exit: { to: { district: 'SQUARE', screen: 'sleigh' }, side: 'left' },
    }),
  },
});
