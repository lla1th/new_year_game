import { defineScreen, sceneObject } from '../../game/scene/define';
import type { ScreenGame } from '../../game/scene/types';
import type { SuspectId } from '../../puzzles/logic/case';
import { flagOf, topicStatus } from '../../puzzles/logic/case';
import type { PuzzleId } from '../../game/data/types';
import { askForHelp, boilWater, coolPlombir, giveFeather, swapCane } from './doors';
import { gossip } from './gossip';
import { askAboutGromov, signSaucer, steamList, tradeFoil } from './gromovSteps';
import { clueActions, FINISH_CASE, RETURN_STAR, VERDICT_SCENE } from './steps';


/** Вердикт: P-VERDICT, при успехе — объяснение, подарки и оттаивание Брюзгина. */
async function verdict(g: ScreenGame): Promise<void> {
  if (await g.openPuzzle('P-VERDICT')) await g.run(VERDICT_SCENE);
}

/** Пассажир: разговор с соседом, просьба, первый расспрос, дальше — меню тем с пунктом «Спросить о находке». */
const suspect = (id: SuspectId) => async (g: ScreenGame) => {
  if (g.has('EXPRESS_BRYUZGIN_THAWED')) return g.say(id, `express.${id}.after`);
  if (await gossip(g, id)) return;
  await askForHelp(g, id);
  await askAboutGromov(g, id);
  const asked = flagOf('ASKED', id);
  if (!g.has(asked)) {
    await g.dialog(`express_ask_${id}`);
    g.set(asked);
  }
  const talk = await g.openTalk(id);
  if (talk === 'evidence') await g.openPuzzle(`P-ASK-${id.toUpperCase()}` as PuzzleId);
  else if (talk === 'idle' && topicStatus({ hasClue: c => g.hasClue(c), hasFlag: f => g.has(f) }, id) === 'search') await g.say('ksyusha', `express.ask.search.${id}`);
  g.checkpoint();
};

export default defineScreen({
  id: 'dining', district: 'STATION',
  background: 'bg_train_dining', width: 2880, footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[750,0.76],[940,0.96],[1060,1.02]] },
  walkable: [[[120, 860], [2760, 860], [2760, 1060], [120, 1060]], [[120, 740], [320, 740], [320, 890], [120, 890]], [[2220, 745], [2430, 745], [2430, 890], [2220, 890]]],
  blockers: [[[2640, 952], [2880, 905], [2880, 1080], [2530, 1080]]],
  points: { spawn: [235, 920], spitz_spawn: [160, 935], gifts_lookout: [1850, 1005], award_lookout: [2410, 969], contact_fifa: [928, 677], contact_fifa_finale: [928, 677], contact_peacock: [1456, 680], samovarova_a: [580, 936], samovarova_b: [1070, 936] },
  arrivals: {
    corridor: { ksyusha: [235, 920], spitz: [160, 935] },
    corridor_rear: { ksyusha: [2320, 880], spitz: [2275, 930] },
  },
  async onEnter(g) {
    if (g.has('EXPRESS_VERDICT')) {
      // Старые сохранения могли записать оттаивание в купе до переноса финала.
      if (!g.has('EXPRESS_BODY_MOVED') && g.has('EXPRESS_BRYUZGIN_THAWED')) { g.set('EXPRESS_BODY_MOVED'); g.checkpoint(); }
      if (!g.has('EXPRESS_SOLVED') && !g.hasClue('CLUE_TWO_SPIRITS')) await g.run(FINISH_CASE);
    } else if (!g.has('EXPRESS_LEKHA_BRIEFED')) {
      await g.dialog('express_lekha_briefing');
      g.clue('CLUE_CRY_STATEMENT');
      await g.say('ksyusha', 'express.find.CLUE_CRY_STATEMENT');
      g.set('EXPRESS_LEKHA_BRIEFED');
      g.checkpoint();
    }
  },
  objects: {
    // Пропорции по общей сцене с подарками: пассажиры ниже сидящего Брюзгина.
    ledenchik_standing: sceneObject({ at: [1786, 784], scale: 0.72, sprite: { texture: 'ledenchik_body', anim: 'ledenchik_sleep', speaker: 'ledenchik', ambient: 'ambient.ledenchik_sleep' }, states: [{ when: { not: 'EXPRESS_BODY_MOVED' }, visible: false }] }),
    fifa_standing: sceneObject({ at: [985, 848], scale: 0.62, sprite: { texture: 'fifa_stand', speaker: 'fifa', canTurn: true, ambient: 'ambient.fifa_guest' }, states: [{ when: { not: 'EXPRESS_FIFA_STOOD' }, visible: false }], flip: true }),
    bryuzgin_stretcher: sceneObject({ at: [2050, 937], sprite: { texture: 'express_stretcher' }, states: [{ when: 'EXPRESS_BRYUZGIN_THAWED', visible: false }, { when: { not: 'EXPRESS_BODY_MOVED' }, visible: false }] }),
    bryuzgin_carried: sceneObject({ at: [2050, 837], depthY: 938, scale: 0.62, sprite: { texture: 'bryuzgin_lying' }, frozen: { until: 'EXPRESS_BRYUZGIN_THAWED' }, states: [{ when: 'EXPRESS_BRYUZGIN_THAWED', visible: false }, { when: { not: 'EXPRESS_BODY_MOVED' }, visible: false }] }),
    napkin: sceneObject({
      at: [760, 623],
      scale: 0.5,
      sprite: { texture: 'train_napkin' },
      click: { size: [58, 42], offset: [-4, 2] },
      approach: { at: [-131, 288], face: 'ur' },
      cursor: 'eye',
      ...clueActions('CLUE_NAPKIN'),
    }),
    dinner_ticket: sceneObject({
      at: [1298, 619],
      scale: 0.75,
      sprite: { texture: 'train_dinner_ticket' },
      click: { size: [68, 36], offset: [5, 2] },
      approach: { at: [3, 280], face: 'ul' },
      cursor: 'eye',
      ...clueActions('CLUE_DINNER_TICKET'),
    }),
    to_corridor: sceneObject({
      at: [190, 760],
      click: { size: [346, 672], offset: [-12, 45] },
      approach: { at: [30, 140], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'corridor' }, side: 'left' },
    }),
    to_corridor_rear: sceneObject({
      at: [2323, 754],
      click: { size: [283, 565], offset: [-3, 48] },
      approach: { at: [-3, 126], face: 'ur' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'corridor_rear' }, side: 'right' },
    }),
    lekha: sceneObject({
      at: [2495, 882],
      sprite: { texture: 'lekha_detective_still', anim: 'lekha_detective', ambient: 'ambient.lekha' },
      click: { size: [120, 365], offset: [5, 28] },
      approach: { at: [133, 34], face: 'ul' },
      cursor: 'talk',
      async onUse(g) {
        if (g.has('SQUARE_STAR_LIT')) await g.say('lekha', 'express.lekha.star_lit');
        else if (g.has('EXPRESS_SOLVED')) await g.say('lekha', 'express.lekha.return_star');
        else if (g.has('EXPRESS_VERDICT')) await g.say('lekha', 'express.lekha.ask_fifa');
        else await verdict(g);
      },
    }),
    board: sceneObject({
      at: [2690, 520],
      click: { size: [260, 280] },
      approach: { at: [2, 410], face: 'ur' },
      cursor: 'hand',
      highlight: { mode: { contour: [[2508,484],[2502,288],[2538,248],[2796,244],[2844,268],[2856,476],[2808,516],[2544,520]] } },
      async onUse(g) {
        if (g.has('EXPRESS_SOLVED') || g.has('EXPRESS_VERDICT')) await g.openPuzzle('P-VERDICT');
        else await verdict(g);
      },
    }),
    samovarova: sceneObject({
      at: [580, 936], scale: 0.78,
      sprite: { texture: 'samovarova_body', anim: 'samovarova_pour', ambient: 'ambient.samovarova_pour', route: ['samovarova_a', 'samovarova_b'] },
      states: [{ when: 'EXPRESS_BODY_MOVED', visible: false }],
      click: { size: [170, 246], offset: [0, 4] },
      approach: { at: [-130, 63], face: 'ur' },
      cursor: 'talk',
      hiddenIf: 'EXPRESS_BODY_MOVED',
      onUse: suspect('samovarova'),
      onItem: { ITEM_BUCKET_WATER: boilWater, ITEM_PASSENGER_LIST: steamList },
    }),
    fifa: sceneObject({
      at: [856, 729], scale: 0.76,
      depthY: 708,
      flip: true,
      sprite: { texture: 'fifa_body', anim: 'fifa_sit', ambient: 'ambient.fifa_sit' },
      states: [{ when: 'EXPRESS_BODY_MOVED', visible: false }],
      click: { size: [137, 190], offset: [26, 3] },
      approach: { at: [58, 166], face: 'ul' },
      cursor: 'talk',
      hiddenIf: 'EXPRESS_BODY_MOVED',
      onUse: suspect('fifa'),
      onItem: { ITEM_FEATHER: giveFeather, ITEM_FOIL: tradeFoil },
    }),
    plombir: sceneObject({
      at: [1155, 700], scale: 0.72,
      depthY: 699,
      sprite: { texture: 'plombir_body', anim: 'plombir_fan', ambient: 'ambient.plombir_fan' },
      click: { size: [146, 174], offset: [3, 3] },
      approach: { at: [-35, 227], face: 'ur' },
      cursor: 'talk',
      onUse: suspect('plombir'),
      onItem: { ITEM_BUCKET_SNOW: coolPlombir },
    }),
    peacock: sceneObject({
      at: [1390, 704],
      depthY: 709,
      scale: 0.76,
      flip: true,
      sprite: { texture: 'beloper_body', anim: 'beloper_tea', ambient: 'ambient.beloper_tea' },
      click: { size: [151, 210], offset: [39, 3] },
      approach: { at: [65, 197], face: 'ul' },
      cursor: 'talk',
      onUse: suspect('peacock'),
      onItem: { ITEM_LIPSTICK: signSaucer },
    }),
    ledenchik: sceneObject({
      at: [1783, 738],
      depthY: 711,
      scale: 0.76,
      sprite: { texture: 'ledenchik_seated', ambient: 'ambient.ledenchik_sleep' },
      states: [{ when: 'EXPRESS_BODY_MOVED', visible: false }],
      click: { size: [119, 214], offset: [-10, 27] },
      approach: { at: [-43, 173], face: 'ur' },
      cursor: 'talk',
      highlight: { mode: 'glow', with: ['ledenchik_standing'] },
      onUse: suspect('ledenchik'),
      onItem: { ITEM_ICICLE: swapCane },
    }),
    samovarova_finale: sceneObject({
      at: [1235, 930], scale: 0.78,
      sprite: { texture: 'samovarova_body', anim: 'samovarova_pour', speaker: 'samovarova', ambient: 'ambient.samovarova_guest' },
      states: [{ when: { not: 'EXPRESS_BODY_MOVED' }, visible: false }],
      click: { size: [170, 246], offset: [0, 4] },
      approach: { at: [-177, 47], face: 'ur' },
      cursor: 'talk',
      enabledIf: 'EXPRESS_BODY_MOVED',
      onUse: g => g.say('samovarova', 'express.samovarova.after'),
      onInspect: g => g.say('ksyusha', 'station.samovarova.inspect'),
    }),
    fifa_finale: sceneObject({
      at: [856, 729], scale: 0.76,
      depthY: 708,
      flip: true,
      sprite: { texture: 'fifa_body', anim: 'fifa_sit', speaker: 'fifa', ambient: 'ambient.fifa_guest' },
      states: [{ when: 'EXPRESS_FIFA_STOOD', visible: false }, { when: { not: 'EXPRESS_BODY_MOVED' }, visible: false }],
      click: { shape: [[-43, -188], [94, -188], [94, -96], [162, -96], [186, 130], [68, 127], [48, 4], [-43, 4]] },
      approach: { at: [-85, 143], face: 'ul' },
      cursor: 'talk',
      enabledIf: 'EXPRESS_BODY_MOVED',
      highlight: { mode: 'glow', with: ['fifa_standing'] },
      async onUse(g) {
        if (g.has('EXPRESS_BRYUZGIN_THAWED') && !g.has('EXPRESS_SOLVED')) await g.run(RETURN_STAR);
        else await g.say('fifa', 'express.fifa.after');
      },
      onInspect: g => g.say('ksyusha', 'station.fifa.inspect'),
    }),
    bryuzgin_thawed: sceneObject({
      at: [1956, 757],
      flip: true,
      sprite: { texture: 'bryuzgin_body_gifts', anim: 'bryuzgin_gifts_sit', speaker: 'bryuzgin', ambient: 'ambient.bryuzgin_gifts_sit' },
      states: [{ when: { not: 'EXPRESS_BRYUZGIN_THAWED' }, visible: false }],
      click: { size: [172, 261], offset: [29, 4] },
      approach: { at: [-134, 150], face: 'ur' },
      cursor: 'talk',
      enabledIf: 'EXPRESS_BRYUZGIN_THAWED',
      onUse: g => g.say('bryuzgin', 'express.bryuzgin.thawed'),
      onInspect: g => g.say('ksyusha', 'station.bryuzgin_thawed.inspect'),
    }),
    // Карамельная трость у столика Леденчика: без замены не отдаёт.
    cane: sceneObject({
      at: [1925, 772],
      scale: 0.62,
      sprite: { texture: 'train_cane' },
      states: [{ when: 'EXP_CANE_TAKEN', visible: false }],
      click: { size: [80, 150], offset: [0, 0] },
      approach: { at: [-60, 140], face: 'ur' },
      cursor: 'hand',
      hiddenIf: 'EXP_CANE_TAKEN',
      async onUse(g) {
        if (g.hasItem('ITEM_ICICLE')) return swapCane(g);
        await g.say('ledenchik', 'station.doors.cane.mine');
        await g.say('ksyusha', 'station.doors.cane.need');
      },
      onInspect: g => g.say('ksyusha', 'station.doors.cane.look'),
      onItem: { ITEM_ICICLE: swapCane },
    }),
  },
});
