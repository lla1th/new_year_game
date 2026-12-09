import { defineScreen, sceneObject } from '../../game/scene/define';
import { lightsOn } from './steps';

export default defineScreen({
  id: 'backyard', district: 'FAIR',
  background: 'bg_fair_backyard', footsteps: 'snow', music: 'mus_town',
  depthScale: { stops: [[800,0.8],[950,0.96],[1060,1.02]] },
  walkable: [[[145, 840], [1840, 840], [1840, 1060], [145, 1060]], [[260, 780], [725, 780], [725, 860], [260, 860]], [[735, 780], [1290, 780], [1290, 860], [735, 860]]],
  blockers: [[[130, 800], [240, 800], [250, 925], [145, 970]]],
  points: { spawn: [1600, 920], spitz_spawn: [1660, 960] },
  arrivals: {
    entrance: { ksyusha: [1600, 920], spitz: [1660, 960] },
  },
  objects: {
    drift_bulb: sceneObject({ at: [445, 755], scale: 0.45, sprite: { texture: 'ITEM_BULB' }, states: [{ when: 'FAIR_DRIFT_BULB', visible: false }] }),
    shed_snowdrift: sceneObject({ at: [427, 788], sprite: { texture: 'prop_shed_snowdrift' }, states: [{ when: 'FAIR_SHED_DUG', visible: false }] }),
    shed_snow_left: sceneObject({ at: [253, 795], scale: 0.21, sprite: { texture: 'prop_shed_snowdrift' }, states: [{ when: { not: 'FAIR_SHED_DUG' }, visible: false }] }),
    shed_snow_right: sceneObject({ at: [623, 783], scale: 0.19, flip: true, sprite: { texture: 'prop_shed_snowdrift' }, states: [{ when: { not: 'FAIR_SHED_DUG' }, visible: false }] }),
    wall_hook: sceneObject({ at: [1144, 592], scale: 0.78, sprite: { texture: 'ITEM_HOOK', rotation: -41 }, states: [{ when: 'FAIR_HOOK_TAKEN', visible: false }, { when: { hasItem: 'ITEM_HOOK' }, visible: false }] }),
    shovel_in_drift: sceneObject({ at: [270, 792], depthY: 796, scale: 0.43, sprite: { texture: 'prop_shovel_in_drift' }, states: [{ when: { not: 'FAIR_SHED_DUG' }, visible: false }] }),
    lever_up: sceneObject({ at: [618, 568], scale: 0.49, sprite: { texture: 'prop_lever_up' }, states: [{ when: { not: 'FAIR_LIT' }, visible: false }] }),
    shed: sceneObject({
      at: [429, 788],
      click: { shape: [[-289,-15],[-212,-94],[-130,-243],[-59,-284],[41,-236],[102,-159],[214,-90],[289,-13],[21,0]] },
      approach: { at: [71, 60], face: 'ul' },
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
      at: [438, 704],
      scale: 0.79,
      sprite: { texture: 'anim_generator' },
      states: [{ when: { not: 'FAIR_SHED_DUG' }, visible: false }],
      click: { size: [280, 240], offset: [2, 26] },
      approach: { at: [22, 186], face: 'ul' },
      cursor: 'gear',
      enabledIf: 'FAIR_SHED_DUG',
      async onUse(g) {
        if (g.has('FAIR_LIT')) await g.say('ksyusha', 'fair.generator.done');
        else if (g.has('FAIR_BULBS_IN')) { if (await g.openPuzzle('P-GEN')) await lightsOn(g); }
        else await g.say('ksyusha', 'fair.generator.need');
      },
      onItem: {
        async ITEM_BULB(g) {
          if (g.has('FAIR_LIT') || g.has('FAIR_BULBS_IN')) return g.wrongItem();
          if (g.count('ITEM_BULB') < 3) return g.say('ksyusha', 'fair.generator.few');
          g.take('ITEM_BULB'); g.take('ITEM_BULB'); g.take('ITEM_BULB');
          g.sfx('sfx_bulb_in');
          g.set('FAIR_BULBS_IN');
          await g.say('ksyusha', 'fair.generator.bulbs');
          if (await g.openPuzzle('P-GEN')) await lightsOn(g);
        },
      },
    }),
    lever: sceneObject({
      at: [618, 568],
      scale: 0.49,
      sprite: { texture: 'prop_lever_down' },
      states: [{ when: 'FAIR_LIT', visible: false }, { when: { not: 'FAIR_SHED_DUG' }, visible: false }],
      click: { size: [100, 130], offset: [2, 32] },
      approach: { at: [42, 322], face: 'ul' },
      cursor: 'eye',
      enabledIf: 'FAIR_SHED_DUG',
      highlight: { mode: 'glow', with: ['lever_up'] },
      onUse: g => g.say('ksyusha', 'fair.lever.plain'),
      onItem: { async ITEM_LOUPE(g) { g.clue('CLUE_FUR'); await g.say('ksyusha', 'fair.lever.fur'); } },
    }),
    chest: sceneObject({
      at: [1020, 730],
      click: { size: [260, 190] },
      approach: { at: [0, 160], face: 'ur' },
      cursor: 'hand',
      highlight: { mode: { contour: [[904,636],[912,564],[952,548],[1100,548],[1112,564],[1088,632],[1132,652],[1128,724],[932,728],[928,656]] } },
      async onUse(g) {
        if (g.hasClue('CLUE_COSTUME_TAG')) return g.say('ksyusha', 'fair.chest.empty');
        g.clue('CLUE_COSTUME_TAG');
        await g.say('ksyusha', 'fair.chest.tag');
      },
    }),
    hook: sceneObject({
      at: [1117, 592],
      click: { size: [31, 102], offset: [-0.5, 0] },
      approach: { at: [-97, 298], face: 'ur' },
      cursor: 'hand',
      async onUse(g) {
        if (g.has('FAIR_HOOK_TAKEN')) return g.say('ksyusha', 'fair.hook.gone');
        g.set('FAIR_HOOK_TAKEN'); g.give('ITEM_HOOK');
        await g.say('ksyusha', 'fair.hook.take');
      },
    }),
    stage: sceneObject({
      at: [1570, 740],
      click: { size: [520, 480] },
      approach: { at: [-10, 150], face: 'ur' },
      cursor: 'eye',
      highlight: { mode: { contour: [[1304,708],[1328,588],[1300,408],[1316,320],[1368,292],[1416,300],[1496,244],[1564,212],[1620,248],[1680,308],[1744,292],[1804,324],[1812,416],[1788,588],[1860,720],[1800,752],[1348,748]] } },
    }),
    to_entrance: sceneObject({
      at: [1840, 1020],
      click: { size: [160, 320] },
      approach: { at: [-140, -120], face: 'ur' },
      cursor: 'exit',
      exit: { to: { district: 'FAIR', screen: 'entrance' }, side: 'right' },
    }),
  },
});
