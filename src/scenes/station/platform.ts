import { defineScreen, rect, sceneObject } from '../../game/scene/define';
import { encounter } from '../town';
import type { ScreenGame } from '../../game/scene/types';
import { fillBucket } from './doors';


async function checkTicket(g: ScreenGame): Promise<void> {
  if (!g.hasItem('ITEM_TRAIN_TICKET')) return g.say('walrus', 'station.walrus.ask');
  await g.say('ksyusha', 'station.walrus.offer');
  await g.play('station_check_ticket');
  await g.say('walrus', 'station.walrus.checked');
  g.take('ITEM_TRAIN_TICKET');
  g.sfx('sfx_factory_door');
  g.set('STATION_TURNSTILE_OPEN');
  g.checkpoint();
}

async function findHotdog(g: ScreenGame): Promise<void> {
  if (g.hasClue('CLUE_HOTDOG')) return g.say('ksyusha', 'station.bin.empty');
  if (g.has('EXPRESS_SOLVED')) return g.say('ksyusha', 'station.bin.inspect');
  await g.play('station_spitz_hotdog');
  g.clue('CLUE_HOTDOG');
  g.checkpoint();
  await g.say('ksyusha', 'station.hotdog.taken');
  await g.say('spitz', 'express.find.CLUE_HOTDOG');
}

export default defineScreen({
  id: 'platform', district: 'STATION',
  background: 'bg_station', width: 2880, footsteps: 'floor', music: 'mus_station',
  depthScale: { stops: [[745,0.74],[950,0.96],[1060,1.02]] },
  walkable: [[[100, 860], [2780, 860], [2780, 1060], [100, 1060]], [[120, 770], [250, 770], [250, 880], [120, 880]], [[2300, 735], [2450, 735], [2450, 880], [2300, 880]]],
  blockers: [[[1450, 815], [1940, 815], [1940, 859], [1450, 859]], [[757, 883], [832, 883], [858, 900], [844, 910], [764, 910], [746, 900]], [[1205, 867], [1283, 867], [1283, 909], [1205, 909]], [[783, 1008], [824, 1008], [789, 1080], [733, 1080]]],
  blockersUntil: 'STATION_TURNSTILE_OPEN', closedBlockers: [[[720, 855], [835, 855], [835, 1065], [720, 1065]]],
  points: { spawn: [400, 930], spitz_spawn: [320, 970] },
  arrivals: {
    street: { ksyusha: [330, 935], spitz: [404, 975] },
    chapel: { ksyusha: [420, 935], spitz: [346, 975] },
    square: { ksyusha: [218, 866], spitz: [272, 920] },
    corridor: { ksyusha: [2370, 832], spitz: [2350, 912] },
  },
  objects: {
    lane_street: sceneObject({
      at: [155, 840], click: { size: [240, 76], offset: [0, 38] },
      approach: { at: [175, 95], face: 'dl' }, enabledIf: 'SQUARE_REACHED',
      exit: { to: { district: 'HOME', screen: 'street' }, side: 'down', when: 'SQUARE_REACHED' },
    }),
    lane_chapel: sceneObject({
      at: [520, 840], click: { size: [240, 76], offset: [0, 38] },
      approach: { at: [-155, 95], face: 'dr' }, enabledIf: 'SQUARE_REACHED',
      exit: { to: { district: 'CHAPEL', screen: 'chapel' }, side: 'down', when: 'SQUARE_REACHED' },
    }),
    // Клик по вагону или за ограждением до проверки билета приводит к моржу со стороны входа.
    guarded_platform: sceneObject({
      at: [690, 928], click: { absolute: true, shape: rect(835, 349, 2045, 731) },
      approach: { at: [0, 0], face: 'ur' }, cursor: 'talk',
      hiddenIf: 'STATION_TURNSTILE_OPEN', highlight: { mode: 'none' },
      onUse: checkTicket,
      onInspect: g => g.say('ksyusha', 'station.train_door.locked'),
    }),
    crate_gate: sceneObject({ at: [1906, 798], sprite: { texture: 'station_crate' }, states: [{ when: 'STATION_TURNSTILE_OPEN', visible: false }], scale: 0 }),
    loco: sceneObject({
      at: [1030, 650],
      click: { size: [780, 420] },
      approach: { at: [-355, 287], face: 'ur' },
      cursor: 'eye',
      highlight: { mode: { contour: [[618,668],[678,596],[714,520],[714,440],[774,408],[774,340],[744,288],[810,264],[882,280],[888,316],[864,408],[942,416],[930,352],[990,328],[1038,352],[1050,416],[1236,412],[1224,376],[1296,340],[1386,332],[1464,368],[1476,544],[1404,564],[1386,660],[1248,684],[930,688],[810,676]] } },
    }),
    turnstile: sceneObject({
      at: [815, 900],
      click: { size: [230, 260] },
      approach: { at: [-140, 50], face: 'ur' },
      cursor: 'hand',
      highlight: { mode: { contour: [[708,896],[738,864],[744,756],[726,732],[762,700],[792,676],[828,684],[846,716],[864,736],[960,740],[954,764],[864,768],[942,836],[918,852],[846,788],[846,872],[882,896],[846,920],[744,920]] } },
      onUse: g => g.has('STATION_TURNSTILE_OPEN') ? g.say('ksyusha', 'station.turnstile.opened') : checkTicket(g),
      onInspect: g => g.say('ksyusha', g.has('STATION_TURNSTILE_OPEN') ? 'station.turnstile.opened' : 'station.turnstile.inspect'),
    }),
    walrus: sceneObject({
      at: [1032, 884],
      flip: true,
      sprite: { texture: 'walrus_inspector_body', anim: 'walrus_tickets', ambient: 'ambient.walrus_tickets' },
      click: { size: [226, 336], offset: [-4, 6] },
      approach: { at: [-342, 44], face: 'ur' },
      cursor: 'talk',
      async onUse(g) {
        if (!g.has('STATION_TURNSTILE_OPEN') && g.hasItem('ITEM_TRAIN_TICKET')) return checkTicket(g);
        if (g.has('SQUARE_TOWN_BATCH') && !g.has('SQUARE_TOWN_DELIVERED') && !g.has('MIDNIGHT')) return encounter(g, 'SQUARE_TOWN_DELIVERED');
        if (!g.has('EXPRESS_SOLVED')) await encounter(g, 'SQUARE_TOWN_RAIL_TIME');
        if (g.has('STATION_TURNSTILE_OPEN')) await g.say('walrus', 'station.walrus.after');
        else await checkTicket(g);
      },
      onItem: { ITEM_TRAIN_TICKET: g => g.has('STATION_TURNSTILE_OPEN') ? g.wrongItem() : checkTicket(g) },
    }),
    bin: sceneObject({
      at: [1244, 900],
      scale: 0.53,
      sprite: { texture: 'prop_trash_bin' },
      click: { size: [110, 170], offset: [1, 10] },
      approach: { at: [0, 60], face: 'ur' },
      cursor: 'hand',
      enabledIf: 'STATION_TURNSTILE_OPEN',
      onUse: findHotdog, onInspect: findHotdog,
    }),
    train_door: sceneObject({
      at: [2440, 740],
      click: { size: [286, 432], offset: [-1, 41] },
      approach: { at: [-70, 60], face: 'ur' },
      cursor: 'exit',
      enabledIf: 'STATION_TURNSTILE_OPEN',
      exit: { to: { district: 'STATION', screen: 'corridor' }, side: 'right' },
    }),
    snow_edge: sceneObject({
      at: [2700, 740],
      click: { absolute: true, shape: [[2590, 690], [2860, 690], [2860, 762], [2590, 762]] },
      approach: { at: [-20, 135], face: 'ur' },
      cursor: 'hand',
      enabledIf: 'STATION_TURNSTILE_OPEN',
      onUse: fillBucket, onInspect: fillBucket,
      onItem: { ITEM_BUCKET: fillBucket },
    }),
    crow: sceneObject({
      at: [1637, 551],
      scale: 0.8,
      flip: true,
      sprite: { texture: 'crow_body', anim: 'crow', ambient: 'ambient.crow_station' },
      // Прилетает с площади, когда открыт турникет: до этого к киоску не подойти, и одна Ворона не сидит в двух местах.
      states: [{ when: { not: 'STATION_TURNSTILE_OPEN' }, visible: false }],
      click: { size: [82, 116], offset: [-1, 4] },
      approach: { at: [-149, 367], face: 'ur' },
      cursor: 'talk',
      enabledIf: 'STATION_TURNSTILE_OPEN',
      async onUse(g) {
        if (g.hasClue('CLUE_STAR_HAIR') && !g.has('EXPRESS_SOLVED')) await encounter(g, 'SQUARE_TOWN_PRESS');
        await g.openTalk('crow');
      },
    }),
    to_square: sceneObject({
      at: [190, 840],
      click: { absolute: true, shape: [[0, 455], [172, 420], [291, 477], [348, 610], [357, 789], [0, 789]] },
      approach: { at: [20, -2], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'SQUARE' }, side: 'left' },
    }),
  },
});
