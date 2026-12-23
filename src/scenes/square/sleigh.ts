import { defineScreen, sceneObject, rect } from '../../game/scene/define';
import { collectGift, promiseGuessed } from '../factory/gifts';
import { factoryHoldsPlayer } from '../../game/map/cityAccess';

/*
 * Переулок с санями: ключ Ники сдвигает сани в карман справа (ART_BIBLE T23, «Переулок с санями»).
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 */
export default defineScreen({
  id: 'sleigh', district: 'SQUARE',
  background: 'bg_square_sleigh', footsteps: 'snow', music: 'mus_square',
  depthScale: { stops: [[560, 0.4], [760, 0.7], [917, 0.96], [1060, 1.04]] },
  walkable: [[[100, 1060], [100, 900], [650, 780], [1000, 600], [1300, 560], [1500, 700], [1800, 800], [1880, 1060]]],
  // Пока сани не сдвинуты, они перекрывают проход к арке фабрики.
  blockersUntil: 'SLEIGH_MOVED', closedBlockers: [rect(960, 627, 325, 36)],
  points: {
    spawn: [330, 960], spitz_spawn: [590, 917],
    sleigh_step: [1072, 632], sleigh_seat: [1097, 541], sleigh_disembark: [1385, 802],
    spitz_sleigh_wait: [1318, 833], sleigh_lookout: [787, 851], spitz_lookout: [690, 879],
    konditer_sleigh_wait: [1550, 896], pryanya_sleigh_step: [1354, 799], pryanya_sleigh_board: [1442, 735],
    pryanya_sleigh_turn: [1678, 827], pryanya_sleigh_exit: [-240, 983],
  },
  arrivals: { yard: { ksyusha: [1120, 680], spitz: [1070, 725] } },
  async onEnter(g) {
    if (!g.has('FACTORY_RECONCILED') || g.has('FACTORY_PRYANYA_RODE') || g.has('MIDNIGHT')) return;
    g.set('FACTORY_SLEIGH_DEPARTED');
    await g.cutscene('pryanya_ride');   // ролик: поездка и удар о фонарь у ёлки
    await g.goto('SQUARE', 'tree');
  },
  objects: {
    sleigh_back: sceneObject({ at: [1125, 660], depthY: 652, scale: 0.52, sprite: { texture: 'prop_nika_sleigh_back' }, states: [{ when: 'SLEIGH_MOVED', visible: false }] }),
    sleigh_front: sceneObject({ at: [1125, 660], depthY: 662, scale: 0.52, sprite: { texture: 'prop_nika_sleigh_front' }, states: [{ when: 'SLEIGH_MOVED', visible: false }] }),
    sleigh_parked_back: sceneObject({
      at: [1546, 767], depthY: 760, scale: 0.59, sprite: { texture: 'prop_nika_sleigh_back' },
      states: [{ when: 'FACTORY_SLEIGH_DEPARTED', visible: false }, { when: { not: 'SLEIGH_MOVED' }, visible: false }],
    }),
    sleigh_parked_front: sceneObject({
      at: [1546, 767], depthY: 770, scale: 0.59, sprite: { texture: 'prop_nika_sleigh_front' },
      states: [{ when: 'FACTORY_SLEIGH_DEPARTED', visible: false }, { when: { not: 'SLEIGH_MOVED' }, visible: false }],
    }),
    sleigh: sceneObject({
      at: [1118, 648], click: { size: [408, 211] }, approach: { at: [-110, 34], face: 'ur' }, cursor: 'hand', hiddenIf: 'SLEIGH_MOVED',
      highlight: { mode: 'glow', with: ['sleigh_back', 'sleigh_front', 'sleigh_parked_back', 'sleigh_parked_front'] },
      onUse: g => g.say('ksyusha', 'square.to_factory.locked'),
      onItem: {
        async ITEM_SLEIGH_KEY(g) {
          await g.cutscene('nika_sleigh_park');
          g.set('SLEIGH_MOVED');
          g.take('ITEM_SLEIGH_KEY');   // остаётся в санях до подарка Пряне
          await g.say('ksyusha', 'square.sleigh.moved');
          g.checkpoint();
        },
      },
    }),
    sleigh_parked: sceneObject({
      at: [1550, 758], click: { size: [410, 225] }, approach: { at: [-160, 37], face: 'ur' }, cursor: 'eye',
      enabledIf: 'SLEIGH_MOVED', hiddenIf: 'FACTORY_SLEIGH_DEPARTED',
      highlight: { mode: 'glow', with: ['sleigh_parked_back', 'sleigh_parked_front'] },
      async onUse(g) {
        // В старых сохранениях ключ уже может быть у Ксюши.
        if (g.hasItem('ITEM_SLEIGH_KEY') || g.has('FACTORY_RECONCILED')) return g.say('ksyusha', 'square.sleigh_parked.inspect');
        if (!g.has('FACTORY_PRYANYA_HEARD')) return g.say('ksyusha', 'square.sleigh_parked.key_inside');
        if (!promiseGuessed(g)) return g.say('ksyusha', 'square.sleigh_parked.why');
        g.give('ITEM_SLEIGH_KEY');
        if (!g.hasItem('ITEM_SLEIGH_KEY')) return g.say('ksyusha', 'common.pickup_inventory_full');
        g.checkpoint();
        await g.say('ksyusha', 'square.sleigh_parked.key_take');
      },
    }),
    // Бубенчик закатился к кадке с ёлочкой у пекарни.
    gift_bell: sceneObject({
      at: [660, 745], scale: 0.28, sprite: { texture: 'ITEM_GIFT_BELL' },
      states: [{ when: { not: 'FACTORY_PRYANYA_HEARD' }, visible: false }, { when: 'SQUARE_GIFT_BELL_GONE', visible: false }],
      enabledIf: 'FACTORY_PRYANYA_HEARD', hiddenIf: 'SQUARE_GIFT_BELL_GONE',
      click: { size: [90, 90], offset: [0, 5] }, approach: { at: [80, 55], face: 'ul' }, cursor: 'hand',
      onUse: g => collectGift(g, 'ITEM_GIFT_BELL', 'square.gift_bell.take'),
    }),
    to_factory: sceneObject({
      at: [1295, 500], approach: { at: [-45, 90], face: 'ur' }, cursor: 'exit',
      click: { absolute: true, shape: [[1048, 500], [1056, 345], [1144, 280], [1202, 216], [1287, 192], [1357, 218], [1362, 118], [1408, 102], [1434, 220], [1504, 273], [1514, 474], [1420, 500]] },
      exit: { to: { district: 'FACTORY' }, side: 'up', when: 'SLEIGH_MOVED' },
      async onUse(g) {
        if (g.has('SLEIGH_MOVED')) await g.goto('FACTORY');
        else await g.say('ksyusha', 'square.to_factory.locked');
      },
    }),
    to_square: sceneObject({
      at: [90, 1060], approach: { at: [130, -120], face: 'ul' }, cursor: 'exit',
      click: { absolute: true, shape: [[0, 585], [190, 623], [206, 815], [370, 1060], [0, 1060]] },
      exit: { to: { district: 'SQUARE', screen: 'square' }, side: 'left', when: g => !factoryHoldsPlayer(f => g.has(f)) },
      async onUse(g) {
        if (factoryHoldsPlayer(f => g.has(f))) return g.say('ksyusha', 'square.to_square.gift_first');
        await g.goto('SQUARE', 'square');
      },
    }),
  },
});
