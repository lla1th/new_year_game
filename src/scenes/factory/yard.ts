import { defineScreen, sceneObject } from '../../game/scene/define';
import { encounter } from '../town';
import { collectGift } from './gifts';
import { FACTORY_TICKET, factoryStarted } from './steps';

/*
 * Двор фабрики — первый экран района, между переулком с санями и цехом.
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 */
export default defineScreen({
  id: 'yard', district: 'FACTORY',
  background: 'bg_factory_yard', footsteps: 'snow', music: 'mus_factory',
  depthScale: { stops: [[815, 0.66], [900, 0.82], [1060, 1.05]] },
  walkable: [[[60, 1060], [60, 930], [130, 905], [840, 905], [840, 815], [1160, 815], [1160, 905], [1860, 915], [1860, 1060]]],
  points: { spawn: [420, 985], spitz_spawn: [530, 1010], hall_door: [1000, 835] },
  arrivals: {
    entrance: { ksyusha: [1490, 935], spitz: [1416, 975] },
    bar: { ksyusha: [510, 935], spitz: [584, 975] },
    sleigh: { ksyusha: [230, 985], spitz: [270, 1020] },
    hall: { ksyusha: [1000, 860], spitz: [920, 890] },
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
    lane_entrance: sceneObject({
      at: [1400, 840], click: { size: [240, 76], offset: [0, 38] },
      approach: { at: [-200, 95], face: 'dr' }, enabledIf: 'FACTORY_PRYANYA_RODE',
      exit: { to: { district: 'FAIR', screen: 'entrance' }, side: 'down', when: 'FACTORY_PRYANYA_RODE' },
    }),
    lane_bar: sceneObject({
      at: [300, 840], click: { size: [240, 76], offset: [0, 38] },
      approach: { at: [160, 95], face: 'dl' }, enabledIf: 'FACTORY_PRYANYA_RODE',
      exit: { to: { district: 'SQUARE', screen: 'bar' }, side: 'down', when: 'FACTORY_PRYANYA_RODE' },
    }),
    chimneys: sceneObject({
      at: [1427, 270], approach: { at: [-150, 660], face: 'ur' }, cursor: 'eye',
      click: { absolute: true, shape: [[1360, 0], [1490, 0], [1490, 285], [1360, 270]] },
      onInspect: g => g.say('ksyusha', g.has('FACTORY_VALVE_ON') ? 'factory.chimneys.smoke' : 'factory.chimneys.cold'),
    }),
    sign: sceneObject({
      at: [1003, 520], approach: { at: [-110, 400], face: 'ur' }, cursor: 'eye',
      click: { absolute: true, shape: [[845, 385], [1160, 385], [1160, 505], [1003, 518], [845, 505]] },
    }),
    to_hall: sceneObject({
      at: [1000, 815], approach: { at: [0, 25], face: 'ur' }, cursor: 'exit',
      click: { absolute: true, shape: [[800, 830], [800, 660], [860, 570], [1000, 530], [1140, 570], [1200, 660], [1200, 830]] },
      exit: { to: { district: 'FACTORY', screen: 'hall' }, side: 'up' },
    }),
    boxes: sceneObject({
      at: [1700, 890], approach: { at: [-150, 70], face: 'ur' }, cursor: 'eye',
      click: { absolute: true, shape: [[1515, 885], [1515, 755], [1610, 680], [1720, 615], [1880, 625], [1885, 885]] },
    }),
    // Звёздочка упала в снег у коробок.
    gift_star: sceneObject({
      at: [1639, 894], sprite: { texture: 'prop_hidden_star' },
      states: [{ when: { not: 'FACTORY_PRYANYA_HEARD' }, visible: false }, { when: 'FAIR_GIFT_STAR_GONE', visible: false }],
      enabledIf: 'FACTORY_PRYANYA_HEARD', hiddenIf: 'FAIR_GIFT_STAR_GONE',
      click: { size: [94, 85] }, approach: { at: [-80, 50], face: 'ur' }, cursor: 'hand',
      onUse: g => collectGift(g, 'ITEM_GIFT_STAR', 'factory.gift_star.take'),
    }),
    // Цех заработал — Пряня ждёт обещанную поездку на фоне горящих окон.
    pryanya_waits: sceneObject({
      at: [600, 950], scale: 0.34,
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
      at: [705, 866], scale: 0.84,
      sprite: { texture: 'konditer_body', anim: 'konditer_calm', speaker: 'konditer', canTurn: true, ambient: 'ambient.konditer_out' },
      states: [{ when: { not: 'FACTORY_PRYANYA_RODE' }, visible: false }],
      click: { size: [165, 320], offset: [0, 4] }, approach: { at: [160, 56], face: 'ul' }, cursor: 'talk',
      enabledIf: 'FACTORY_PRYANYA_RODE',
      onInspect: g => g.say('ksyusha', 'factory.konditer_out.inspect'),
      async onUse(g) {
        if (g.has('MIDNIGHT')) return g.say('konditer', 'factory.konditer_out.midnight', 'happy');
        await g.run(FACTORY_TICKET);
        if (g.has('SQUARE_TOWN_STAMP') && !g.has('SQUARE_TOWN_BATCH')) return encounter(g, 'SQUARE_TOWN_BATCH');
        await g.dialog('factory_konditer_yard');
      },
      onItem: { ITEM_COCOA: g => g.say('konditer', 'factory.konditer_calm.cocoa_done') },
    }),
    to_alley: sceneObject({
      at: [70, 1000], approach: { at: [70, -20], face: 'dl' }, cursor: 'exit',
      click: { absolute: true, shape: [[0, 660], [150, 660], [110, 870], [190, 1080], [0, 1080]] },
      // В переулке с санями начинается поездка Пряни, если пора (`square/sleigh.ts`).
      exit: { to: { district: 'SQUARE', screen: 'sleigh' }, side: 'left' },
    }),
  },
});
