import { defineScreen, sceneObject } from '../../game/scene/define';
import { lightsOn } from './steps';

export default defineScreen({
  id: 'backyard', district: 'FAIR',
  background: 'bg_fair_backyard', width: 3240, footsteps: 'snow', music: 'mus_fair',
  backgroundIf: { flag: 'FAIR_LIT', key: 'bg_fair_backyard_lit' },
  depthScale: { stops: [[700, 0.62], [825, 0.81], [920, 0.94], [1050, 1.04]] },
  // Дорожка идёт перед кабелем и огибает крайний столбик у прохода на ярмарку.
  walkable: [
    [[318, 895], [830, 898], [1210, 884], [1530, 898], [1900, 858], [2190, 869],
     [2550, 835], [2690, 812], [3010, 812], [2940, 907], [2770, 1010], [2480, 1052],
     [720, 1052], [345, 983]],
    [[2725, 720], [3050, 720], [3050, 813], [2920, 855], [2640, 855]],
  ],
  blockers: [[[2065, 868], [2365, 868], [2365, 896], [2065, 896]]],   // лавочка зрителей перед сценой
  points: { spawn: [2810, 825], spitz_spawn: [2920, 855] },
  arrivals: {
    entrance: { ksyusha: [2810, 825], spitz: [2920, 855] },
  },
  objects: {
    // Нижний край сугроба лежит на пороге, за кабелем и между каменными опорами.
    drift_bulb: sceneObject({ at: [561, 805], scale: 0.5, sprite: { texture: 'ITEM_BULB' }, states: [{ when: 'FAIR_DRIFT_BULB', visible: false }] }),
    shed_snowdrift: sceneObject({ at: [597, 831], scale: 1.02, sprite: { texture: 'prop_shed_snowdrift' }, states: [{ when: 'FAIR_SHED_DUG', visible: false }] }),
    shed_snow_left: sceneObject({ at: [350, 873], scale: 0.16, sprite: { texture: 'prop_shed_snowdrift' }, states: [{ when: { not: 'FAIR_SHED_DUG' }, visible: false }] }),
    shed_snow_right: sceneObject({ at: [813, 829], scale: 0.275, flip: true, sprite: { texture: 'prop_shed_snowdrift' }, states: [{ when: { not: 'FAIR_SHED_DUG' }, visible: false }] }),
    wall_hook: sceneObject({ at: [1621, 622], scale: 0.94, sprite: { texture: 'ITEM_HOOK', rotation: -41 }, states: [{ when: 'FAIR_HOOK_TAKEN', visible: false }, { when: { hasItem: 'ITEM_HOOK' }, visible: false }] }),
    shovel_in_drift: sceneObject({ at: [822, 817], scale: 0.53, sprite: { texture: 'prop_shovel_in_drift', rotation: 11 }, states: [{ when: { not: 'FAIR_SHED_DUG' }, visible: false }] }),
    lever_up: sceneObject({ at: [835, 577], scale: 0.8, sprite: { texture: 'prop_lever_up' }, states: [{ when: { not: 'FAIR_LIT' }, visible: false }] }),
    shed: sceneObject({
      at: [597, 831],
      click: { shape: [[-298,-20],[-230,-89],[-185,-178],[-150,-196],[-131,-241],[-76,-288],[-12,-265],[33,-222],[95,-188],[130,-145],[151,-151],[190,-108],[247,-72],[297,-20],[210,-6],[-186,-4]] },
      approach: { at: [137, 77], face: 'ul' },
      cursor: 'hand',
      hiddenIf: 'FAIR_SHED_DUG',
      highlight: { mode: 'glow', with: ['shed_snowdrift'] },
      onUse: g => g.say('ksyusha', 'fair.shed.blocked'),
      onItem: {
        async ITEM_SHOVEL(g) {
          await g.play('fair_dig_shed');
          g.take('ITEM_SHOVEL'); g.set('FAIR_SHED_DUG'); g.set('FAIR_DRIFT_BULB'); g.give('ITEM_BULB');
          g.checkpoint();
          await g.say('ksyusha', 'fair.shed.dug');
        },
      },
    }),
    generator: sceneObject({
      // Генератор и подключённый к нему кабель нарисованы на панораме f05.
      at: [530, 812],
      click: { absolute: true, shape: [[348,810],[348,607],[386,555],[420,515],[470,510],[484,468],[530,449],[575,469],[589,517],[658,523],[701,575],[728,801],[638,807],[625,782],[482,789],[478,812]] },
      approach: { at: [204, 96], face: 'ul' },
      cursor: 'gear',
      enabledIf: 'FAIR_SHED_DUG',
      onInspect: g => g.say('ksyusha', g.has('FAIR_LIT') ? 'fair.generator.running'
        : g.has('FAIR_BULBS_IN') ? 'fair.generator.bulbs' : 'fair.generator.inspect'),
      async onUse(g) {
        if (g.has('FAIR_LIT')) await g.say('ksyusha', 'fair.generator.done');
        else if (g.has('FAIR_BULBS_IN')) { if (await g.openPuzzle('P-GEN')) await lightsOn(g); }
        else await g.say('ksyusha', ['fair.generator.empty', 'fair.generator.one', 'fair.generator.few'][g.count('ITEM_BULB')] ?? 'fair.generator.ready');
      },
      onItem: {
        async ITEM_BULB(g) {
          if (g.has('FAIR_LIT') || g.has('FAIR_BULBS_IN')) return g.wrongItem();
          if (g.count('ITEM_BULB') < 3) return g.say('ksyusha', g.count('ITEM_BULB') === 1 ? 'fair.generator.one' : 'fair.generator.few');
          g.take('ITEM_BULB'); g.take('ITEM_BULB'); g.take('ITEM_BULB');
          g.sfx('sfx_bulb_in');
          g.set('FAIR_BULBS_IN');
          await g.say('ksyusha', 'fair.generator.bulbs');
          if (await g.openPuzzle('P-GEN')) await lightsOn(g);
        },
      },
    }),
    lever: sceneObject({
      at: [835, 577],
      scale: 0.8,
      sprite: { texture: 'prop_lever_down' },
      states: [{ when: 'FAIR_LIT', visible: false }, { when: { not: 'FAIR_SHED_DUG' }, visible: false }],
      click: { size: [115, 145], offset: [0, 25] },
      approach: { at: [65, 341], face: 'ul' },
      cursor: 'eye',
      enabledIf: 'FAIR_SHED_DUG',
      highlight: { mode: 'glow', with: ['lever_up'] },
      async onInspect(g) {
        if (!g.hasClue('CLUE_FUR')) { g.clue('CLUE_FUR'); g.checkpoint(); }
        await g.say('ksyusha', 'fair.lever.fur');
      },
    }),
    chest: sceneObject({
      at: [1488, 772],
      click: { absolute: true, shape: [[1352,651],[1363,558],[1580,558],[1565,647],[1620,667],[1620,770],[1388,771],[1354,739]] },
      approach: { at: [-194, 139], face: 'ur' },
      cursor: 'hand',
      async onUse(g) {
        if (g.hasClue('CLUE_COSTUME_TAG')) return g.say('ksyusha', 'fair.chest.empty');
        g.clue('CLUE_COSTUME_TAG');
        await g.say('ksyusha', 'fair.chest.tag');
      },
    }),
    hook: sceneObject({
      at: [1621, 622],
      click: { size: [64, 142], offset: [0, 27] },
      approach: { at: [-316, 293], face: 'ur' },
      cursor: 'hand',
      highlight: { mode: 'glow', with: ['wall_hook'] },
      onInspect: g => g.say('ksyusha', g.has('FAIR_HOOK_TAKEN') || g.hasItem('ITEM_HOOK') ? 'fair.hook.gone' : 'fair.hook.inspect'),
      async onUse(g) {
        if (g.has('FAIR_HOOK_TAKEN')) return g.say('ksyusha', 'fair.hook.gone');
        if (!g.hasItem('ITEM_HOOK')) g.give('ITEM_HOOK');
        if (!g.hasItem('ITEM_HOOK')) return g.say('ksyusha', 'common.pickup_inventory_full');
        g.set('FAIR_HOOK_TAKEN');
        await g.say('ksyusha', 'fair.hook.take');
      },
    }),
    stage: sceneObject({
      at: [2212, 762],
      click: { absolute: true, shape: [[1915,745],[1920,363],[1896,325],[1932,270],[1995,276],[2088,221],[2150,185],[2203,125],[2255,187],[2366,239],[2440,272],[2490,259],[2520,322],[2497,390],[2514,744],[2438,768],[1984,767]] },
      approach: { at: [-212, 158], face: 'ur' },
      cursor: 'hand',
      onInspect: g => g.say('ksyusha', g.has('FAIR_LIT') ? 'fair.stage.lit' : 'fair.stage.inspect'),
      // Костюм Духа пропал (улика из сундука), поэтому представление играют куклами.
      async onUse(g) {
        if (!g.has('FAIR_LIT')) return g.say('ksyusha', 'fair.stage.inspect');
        if (g.has('FAIR_SHOW_SEEN')) return g.cutscene('fair_puppet_show_short');
        await g.cutscene('fair_puppet_show');
        g.set('FAIR_SHOW_SEEN');
        g.checkpoint();
        await g.say('ksyusha', 'fair.show.after');
      },
    }),
    kids: sceneObject({ at: [2215, 896], scale: 0.92, sprite: { texture: 'fair_kids_idle', anim: 'fair_kids' }, states: [{ when: { not: 'FAIR_LIT' }, visible: false }] }),
    balloon_boy: sceneObject({
      at: [2665, 905], scale: 0.95,
      sprite: { texture: 'balloon_boy_idle', ambient: 'ambient.balloon_boy' },
      states: [{ when: { not: 'FAIR_LIT' }, visible: false }],
      enabledIf: 'FAIR_LIT', click: { size: [130, 300], offset: [0, 0] }, approach: { at: [-120, 50], face: 'ur' }, cursor: 'talk',
      onUse: g => g.say('balloon_boy', 'fair.balloon_boy.talk'),
    }),
    to_entrance: sceneObject({
      at: [2905, 751],
      click: { size: [430, 515], offset: [7, 105] },
      approach: { at: [-57, 49], face: 'ur' },
      cursor: 'exit',
      exit: { to: { district: 'FAIR', screen: 'entrance' }, side: 'right' },
    }),
  },
});
