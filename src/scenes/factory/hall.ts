import { defineScreen, sceneObject } from '../../game/scene/define';
import type { ScreenGame } from '../../game/scene/types';
import { factoryHallOpen } from '../../game/map/cityAccess';
import { collectGift, migrateGivenGifts, rememberGift } from './gifts';
import { FACTORY_TICKET, TEST_BATCH, factoryStarted } from './steps';

async function unlockStorage(g: ScreenGame): Promise<void> {
  g.take('ITEM_STORAGE_KEY'); g.set('FACTORY_STORAGE_OPEN');
  g.sfx('sfx_door_creak');
  await g.say('ksyusha', 'factory.storage.unlock');
  await g.goto('FACTORY', 'storage');
}

function giveStorageKey(g: ScreenGame) {
  if (!g.has('FACTORY_STORAGE_OPEN')) g.giveOnce('ITEM_STORAGE_KEY');
}

/** Старые сохранения: цех уже начат — вступление и прятки не повторяем. */
function migrateOldSave(g: ScreenGame) {
  if (factoryStarted(g) && !g.has('FACTORY_INTRO')) g.set('FACTORY_INTRO');
  if ((g.has('FACTORY_PRYANYA_HEARD') || g.has('FACTORY_RECONCILED')) && !g.has('FACTORY_PRYANYA_FOUND')) g.set('FACTORY_PRYANYA_FOUND');
  migrateGivenGifts(g);
}

async function lookAtConveyor(g: ScreenGame) {
  await g.say('ksyusha', g.has('FACTORY_VALVE_ON') ? 'factory.conveyor.running' : 'factory.conveyor.inspect');
}

/** Прятки на конвейере: Пряня притворяется пряником. Найден — знакомится с Ксюшей, но о подарке пока молчит. */
async function findPryanya(g: ScreenGame) {
  await g.say('ksyusha', 'factory.conveyor.suspect');
  if (!await g.openPuzzle('P-HIDE')) return;
  g.set('FACTORY_PRYANYA_FOUND');
  await g.dialog('factory_pryanya_meet');
  if (g.spitzName() === 1) await g.say('pryanya', 'factory.pryanya.namesake');
  await g.say('ksyusha', 'factory.pryanya.met');
  g.checkpoint();
}

async function suggestGift(g: ScreenGame, reply: string) {
  if (!g.has('FACTORY_ORDERS_DONE')) return g.say('konditer', 'factory.konditer.busy');
  if (!g.has('FACTORY_PRYANYA_HEARD')) return g.say('konditer', 'factory.orders.find_pryanya');
  await g.say('konditer', reply);
}

export default defineScreen({
  id: 'hall', district: 'FACTORY',
  background: 'bg_factory_hall', width: 3840, footsteps: 'floor', music: 'mus_factory',
  depthScale: { stops: [[735,0.76],[950,0.96],[1060,1.02]] },
  walkable: [[[80, 800], [3790, 800], [3790, 1060], [80, 1060]], [[80, 750], [270, 750], [270, 835], [80, 835]], [[3470, 750], [3770, 750], [3770, 835], [3470, 835]]],
  // Лента и готовые коробки стоят на полу перед баком.
  blockers: [[[1130, 760], [1270, 760], [1270, 810], [1130, 810]], [[1270, 700], [3120, 700], [3120, 868], [1270, 868]]],
  async onEnter(g) {
    migrateOldSave(g);
    if (g.has('FACTORY_INTRO')) return;
    // Ксюша сразу узнаёт, почему цех встал и почему Кондитер мечется: три беды разом.
    await g.dialog('factory_arrival');
    g.set('FACTORY_INTRO');
    g.checkpoint();
  },
  points: { spawn: [3595, 948], spitz_spawn: [3760, 986], konditer_oven: [700, 870], konditer_desk: [1020, 853] },
  arrivals: {
    storage: { ksyusha: [265, 822], spitz: [420, 881] },
    yard: { ksyusha: [3560, 809], spitz: [3715, 865] },
  },
  objects: {
    marmeladych: sceneObject({
      at: [1358, 756],
      sprite: { texture: 'marmeladych_body', anim: 'marmeladych_hide', ambient: 'ambient.marmeladych_hide' },
      states: [{ when: 'FACTORY_MARM_COCOA', visible: false }],
      click: { size: [220, 270], offset: [8, 22] },
      approach: { at: [-203, 118], face: 'ur' },
      cursor: 'talk',
      hiddenIf: 'FACTORY_MARM_COCOA',
      onUse: g => g.say('marmeladych', 'factory.marmeladych.shake'),
      onItem: {
        async ITEM_COCOA(g) {
          await g.dialog('factory_marmeladych_cocoa');
          if (!g.has('FACTORY_PRYANYA_FOUND')) await g.say('marmeladych', 'factory.marm_cocoa.pryanya');
          g.set('FACTORY_MARM_COCOA');
          giveStorageKey(g);
          g.checkpoint();
        },
      },
      flip: false,
    }),
    marmeladych_chew: sceneObject({
      at: [1204, 786], depthY: 799,
      sprite: { texture: 'marmeladych_body', anim: 'marmeladych_chew', speaker: 'marmeladych', canTurn: true, ambient: 'ambient.marmeladych_chew' },
      states: [{ when: { not: 'FACTORY_MARM_COCOA' }, visible: false }],
      click: { size: [158, 287], offset: [0, 17] },
      approach: { at: [-185, 90], face: 'ur' },
      cursor: 'talk',
      enabledIf: 'FACTORY_MARM_COCOA',
      async onUse(g) {
        // В старых сохранениях Мармеладыч уже мог выпить какао.
        if (!g.has('FACTORY_STORAGE_OPEN') && !g.hasItem('ITEM_STORAGE_KEY')) {
          giveStorageKey(g);
          g.checkpoint();
          return g.say('marmeladych', 'factory.marm_cocoa.3');
        }
        await g.say('marmeladych', g.has('FACTORY_PRYANYA_FOUND') ? 'factory.marmeladych_chew.after' : 'factory.marmeladych_chew.pryanya');
      },
      flip: true,
    }),
    konditer: sceneObject({
      at: [700, 870],
      sprite: { texture: 'konditer_body', anim: 'konditer_papers', ambient: 'ambient.konditer_papers', route: ['konditer_oven', 'konditer_desk'] },
      // Во вступлении (`factory_arrival`) вместо него мечется `konditer_panic`.
      states: [{ when: 'FACTORY_RECONCILED', visible: false }, { when: { not: 'FACTORY_INTRO' }, visible: false }],
      click: { size: [220, 340], offset: [0, 4] },
      approach: { at: [160, 70], face: 'ul' },
      cursor: 'talk',
      hiddenIf: 'FACTORY_RECONCILED',
      async onUse(g) {
        if (!g.has('FACTORY_ORDERS_DONE')) {
          if (!g.has('FACTORY_SACKS_DONE')) {
            await g.say('konditer', 'factory.konditer.busy');
            return g.say('ksyusha', 'factory.orders.sugar');
          }
          await g.say('konditer', 'factory.konditer.orders_ready');
          await g.say('ksyusha', 'factory.bake.request');
          if (!await g.openPuzzle('P-BAKE')) return;
          g.set('FACTORY_ORDERS_DONE');
          g.checkpoint();
          await g.say('konditer', 'factory.orders.thanks');
        }
        if (!g.has('FACTORY_PRYANYA_FOUND')) await g.say('konditer', 'factory.orders.find_pryanya_lost');
        else if (!g.has('FACTORY_PRYANYA_HEARD')) await g.say('konditer', 'factory.orders.find_pryanya');
        else await g.dialog('factory_konditer_notice');
      },
      onItem: {
        ITEM_GIFT_BELL: g => suggestGift(g, 'factory.gift.bell'),
        ITEM_GIFT_STAR: g => suggestGift(g, 'factory.gift.star'),
        ITEM_GIFT_WHEEL: g => suggestGift(g, 'factory.gift.wheel'),
        ITEM_GIFT_HAT: g => suggestGift(g, 'factory.gift.hat'),
        ITEM_COCOA: g => suggestGift(g, 'factory.gift.cocoa'),
        async ITEM_SLEIGH_KEY(g) {
          if (!g.has('FACTORY_ORDERS_DONE')) return g.say('konditer', 'factory.konditer.key_orders');
          if (!g.has('FACTORY_PRYANYA_HEARD')) return g.say('konditer', 'factory.konditer.key_busy');
          await g.dialog('factory_reconcile');
          g.take('ITEM_SLEIGH_KEY'); g.set('FACTORY_RECONCILED');
          g.set('SQUARE_GIFT_BELL_GONE'); g.set('FAIR_GIFT_STAR_GONE');
          g.set('FACTORY_GIFT_WHEEL_GONE'); g.set('FAIR_GIFT_HAT_GONE');
          g.take('ITEM_GIFT_BELL'); g.take('ITEM_GIFT_STAR');
          g.take('ITEM_GIFT_WHEEL'); g.take('ITEM_GIFT_HAT');
          g.give('ITEM_VALVE');
          g.checkpoint();
        },
      },
    }),
    // Колпак для Пряни Кондитер купил ещё в прошлом году и забыл под бумагами на столе. Стоит после Кондитера: клик берёт колпак.
    gift_hat: sceneObject({
      at: [1074.5, 685], depthY: 730, sprite: { texture: 'prop_hidden_hat' },
      states: [{ when: { not: 'FACTORY_PRYANYA_HEARD' }, visible: false }, { when: 'FAIR_GIFT_HAT_GONE', visible: false }],
      enabledIf: 'FACTORY_PRYANYA_HEARD', hiddenIf: 'FAIR_GIFT_HAT_GONE',
      click: { size: [117, 108] }, approach: { at: [-40, 145], face: 'ur' }, cursor: 'hand',
      onUse: g => collectGift(g, 'ITEM_GIFT_HAT', 'factory.gift_hat.take'),
    }),
    // Паника на время вступительного разговора: «Соль! Опять соль!» — бумаги летят из рук.
    konditer_panic: sceneObject({
      at: [700, 870],
      sprite: { texture: 'konditer_body', anim: 'konditer_panic', speaker: 'konditer' },
      states: [{ when: 'FACTORY_INTRO', visible: false }],
    }),
    // Пряники на ленте: среди них прячется Пряня (P-HIDE). Левее бака, чтобы не закрыть гнездо вентиля.
    cookie_rows: sceneObject({
      at: [2330, 752], depthY: 846, scale: 0.5, sprite: { texture: 'prop_factory_cookie_rows' },
      // Лента поехала — вместо солёных рядов по ней едут новые пряники (`factoryMotion.ts`).
      states: [{ when: 'FACTORY_VALVE_ON', visible: false }],
    }),
    // Вентиль и струя за движущимися пряниками (глубина ленты 845, пряников 847).
    glaze_flow: sceneObject({
      at: [2590, 745], depthY: 846, scale: 0.16, sprite: { texture: 'prop_factory_glaze_flow' },
      states: [{ when: { not: 'FACTORY_VALVE_ON' }, visible: false }],
    }),
    valve_on: sceneObject({
      at: [2590, 709], depthY: 846, scale: 0.45, sprite: { texture: 'prop_factory_valve_on' },
      states: [{ when: { not: 'FACTORY_VALVE_ON' }, visible: false }],
    }),
    // После примирения стоит справа от Пряни и смотрит на неё: мир виден в одном кадре.
    konditer_calm: sceneObject({
      at: [3400, 872],
      flip: true,
      sprite: { texture: 'konditer_body', anim: 'konditer_calm', speaker: 'konditer', canTurn: true, ambient: 'ambient.konditer_calm' },
      // После поездки Пряни выходит во двор (`yard.ts`, `konditer_out`).
      states: [{ when: { not: 'FACTORY_RECONCILED' }, visible: false }, { when: 'FACTORY_PRYANYA_RODE', visible: false }],
      click: { size: [168, 327], offset: [1, 4] },
      approach: { at: [170, 75], face: 'ul' },
      cursor: 'talk',
      enabledIf: 'FACTORY_RECONCILED',
      hiddenIf: 'FACTORY_PRYANYA_RODE',
      onInspect: g => g.say('ksyusha', 'factory.konditer_calm.inspect'),
      async onUse(g) {
        if (!g.has('FACTORY_DONE')) return g.run([TEST_BATCH]);
        await g.run(FACTORY_TICKET);
        await g.say('konditer', 'factory.konditer.after');
      },
      onItem: {
        ITEM_COCOA: g => g.say('konditer', g.has('FACTORY_DONE')
          ? 'factory.konditer_calm.cocoa_done' : 'factory.konditer_calm.cocoa_work'),
      },
    }),
    pryanya: sceneObject({
      // В ролике Пряня высотой примерно до колена Кондитера.
      at: [3165, 824], scale: 0.34,
      flip: true,
      sprite: { texture: 'pryanya_body_strike', anim: 'pryanya_strike', canTurn: true, ambient: 'ambient.pryanya_strike' },
      // До пряток Пряня сидит на конвейере, притворяясь пряником (P-HIDE).
      states: [{ when: { not: 'FACTORY_PRYANYA_FOUND' }, visible: false }, { when: 'FACTORY_RECONCILED', visible: false }],
      click: { size: [80, 104], offset: [0, 5] },
      approach: { at: [-130, 90], face: 'ur' },
      cursor: 'talk',
      enabledIf: 'FACTORY_PRYANYA_FOUND',
      hiddenIf: 'FACTORY_RECONCILED',
      // Пряня: знакомство → откровенность только после того, как Ксюша помогла цеху и Кондитер о нём спросил.
      async onUse(g) {
        if (g.has('FACTORY_PRYANYA_HEARD')) return g.say('pryanya', 'factory.pryanya.again');
        if (!g.has('FACTORY_ORDERS_DONE')) return g.say('pryanya', 'factory.pryanya.wait');
        await g.dialog('factory_pryanya_strike');
        await g.say('ksyusha', 'factory.pryanya.gift_search');
        await g.say('ksyusha', 'factory.pryanya.gift_places');
        g.set('FACTORY_PRYANYA_HEARD');
        g.checkpoint();
      },
      onItem: {
        async ITEM_SLEIGH_KEY(g) {
          if (!g.has('FACTORY_ORDERS_DONE')) return g.say('pryanya', 'factory.pryanya.key_orders');
          if (!g.has('FACTORY_PRYANYA_HEARD')) return g.say('pryanya', 'factory.pryanya.key_talk');
          await g.say('pryanya', 'factory.pryanya.key');
        },
        ITEM_GIFT_BELL: g => rememberGift(g, 'ITEM_GIFT_BELL'),
        ITEM_GIFT_STAR: g => rememberGift(g, 'ITEM_GIFT_STAR'),
        ITEM_GIFT_WHEEL: g => rememberGift(g, 'ITEM_GIFT_WHEEL'),
        ITEM_GIFT_HAT: g => rememberGift(g, 'ITEM_GIFT_HAT'),
      },
    }),
    // Мирится и ждёт, пока цех заработает; потом убегает во двор (`yard.ts`, `pryanya_waits`).
    pryanya_ready: sceneObject({
      at: [3210, 874], scale: 0.34,
      flip: true,
      sprite: { texture: 'pryanya_ready_idle', anim: 'pryanya_ready', speaker: 'pryanya', ambient: 'ambient.pryanya_ready' },
      states: [{ when: 'FACTORY_DONE', visible: false }, { when: { not: 'FACTORY_RECONCILED' }, visible: false }],
      click: { size: [66, 104], offset: [0, 5] },
      approach: { at: [-145, 57], face: 'ur' },
      cursor: 'talk',
      enabledIf: 'FACTORY_RECONCILED',
      hiddenIf: 'FACTORY_DONE',
      onInspect: g => g.say('ksyusha', 'factory.pryanya_ready.inspect'),
      onUse: g => g.say('ksyusha', 'factory.to_square.blocked'),
    }),
    ovens: sceneObject({
      at: [610, 745],
      click: { size: [560, 440] },
      approach: { at: [40, 95], face: 'ul' },
      cursor: 'eye',
      onInspect: g => g.say('ksyusha', g.has('FACTORY_VALVE_ON') ? 'factory.ovens.burning' : 'factory.ovens.cold'),
      highlight: { mode: { contour: [[330,735],[326,420],[375,345],[438,250],[446,115],[430,85],[455,55],[505,44],[560,60],[568,100],[556,190],[620,195],[650,215],[668,190],[664,150],[645,125],[675,95],[720,88],[770,98],[782,140],[768,200],[782,265],[840,335],[888,430],[884,735],[640,752],[380,752]] } },
    }),
    vat: sceneObject({
      at: [2590, 725],
      click: { size: [640, 640] },
      approach: { at: [-60, 160], face: 'ur' },
      cursor: 'hand',
      highlight: { mode: { contour: [[2282,728],[2300,665],[2340,655],[2275,520],[2250,455],[2252,425],[2285,300],[2345,195],[2470,120],[2466,70],[2485,45],[2700,45],[2726,70],[2722,115],[2835,190],[2895,300],[2918,425],[2915,460],[2890,560],[2830,655],[2870,680],[2884,728]] } },
      onUse: g => g.say('ksyusha', g.has('FACTORY_VALVE_ON') ? 'factory.vat.flowing' : 'factory.vat.empty'),
      onInspect: g => g.say('ksyusha', g.has('FACTORY_VALVE_ON') ? 'factory.vat.flowing' : 'factory.vat.inspect'),
      onItem: {
        async ITEM_VALVE(g) {
          if (g.has('FACTORY_VALVE_ON')) return g.wrongItem();
          g.take('ITEM_VALVE'); g.set('FACTORY_VALVE_ON');
          await g.cutscene('factory_launch');
          await g.say('ksyusha', 'factory.vat.on');
          await g.say('ksyusha', g.has('FACTORY_SACKS_DONE') ? 'factory.bake.ready' : 'factory.need.sugar');
          g.checkpoint();
        },
      },
    }),
    conveyor: sceneObject({
      at: [2055, 845], sprite: { texture: 'prop_factory_belt' },
      click: { absolute: true, shape: [[1450, 728], [2100, 728], [2100, 665], [2480, 665], [2480, 728], [2820, 728], [2820, 845], [1290, 845], [1290, 770], [1450, 770]] },
      approach: { at: [250, 45], face: 'ur' },
      cursor: 'eye',
      async onUse(g) {
        if (g.has('FACTORY_INTRO') && !g.has('FACTORY_PRYANYA_FOUND')) return findPryanya(g);
        await lookAtConveyor(g);
      },
      onInspect: lookAtConveyor,
    }),
    // Торцы закрывают движущиеся рёбра ленты. Под опорами ещё 23 px для тени.
    belt_rollers: sceneObject({
      at: [2055, 868], depthY: 847, sprite: { texture: 'prop_factory_rollers' },
    }),
    // Полосатая колонна на переднем плане: за ней проходят герои.
    column: sceneObject({ at: [1907, 1100], depthY: 1070, sprite: { texture: 'prop_factory_column' } }),
    storage_door: sceneObject({
      at: [167, 744], depthY: 744,
      sprite: { texture: 'prop_factory_storage_door_closed' },
      states: [{ when: 'FACTORY_STORAGE_OPEN', visible: false }],
    }),
    to_storage: sceneObject({
      at: [167, 744],
      click: { absolute: true, shape: [[20, 750], [20, 440], [80, 340], [167, 315], [255, 340], [312, 440], [312, 750]] },
      approach: { at: [5, 40], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'FACTORY', screen: 'storage' }, side: 'left', when: g => g.has('FACTORY_STORAGE_OPEN') || g.hasItem('ITEM_STORAGE_KEY') },
      async onUse(g) {
        if (g.has('FACTORY_STORAGE_OPEN')) await g.goto('FACTORY', 'storage');
        else if (g.hasItem('ITEM_STORAGE_KEY')) await unlockStorage(g);
        else await g.say('ksyusha', 'factory.to_storage.locked');
      },
      onItem: { ITEM_STORAGE_KEY: unlockStorage },
    }),
    to_yard: sceneObject({
      at: [3620, 745],
      click: { absolute: true, shape: [[3420, 750], [3420, 420], [3500, 270], [3620, 235], [3740, 270], [3800, 420], [3800, 750]] },
      approach: { at: [0, 40], face: 'ur' },
      cursor: 'exit',
      exit: { to: { district: 'FACTORY', screen: 'yard' }, side: 'right', when: g => factoryHallOpen(f => g.has(f)) },
      async onUse(g) {
        if (!factoryHallOpen(f => g.has(f))) return g.say('ksyusha', 'factory.to_square.blocked');
        await g.goto('FACTORY', 'yard');
      },
    }),
  },
});
