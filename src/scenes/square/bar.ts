import { defineScreen, sceneObject, rect } from '../../game/scene/define';
import { encounter } from '../town';
import type { ScreenGame } from '../../game/scene/types';

/** Хмурыч отдаёт пробку один раз; если карманы полны, она ждёт у него. */
async function takeCork(g: ScreenGame) {
  g.give('ITEM_CORK');
  if (!g.hasItem('ITEM_CORK')) return g.say('ksyusha', 'common.pickup_inventory_full');
  await g.say('ksyusha', 'square.bar.cork');
  g.checkpoint();
}

/** Три тоста против Нового года (`dialogs.json` → `bar_toasts`), дуэль «Ворчливая кружка», признание и пробка. */
async function talkToHmurych(g: ScreenGame) {
  if (g.has('MIDNIGHT')) return g.say('hmurych', 'square.hmurych.midnight');
  if (g.has('FAIR_SNOWMAN_NOSE')) return g.say('hmurych', 'square.hmurych.nose');
  if (g.hasItem('ITEM_CORK')) return g.say('hmurych', 'square.hmurych.after');
  if (!g.has('SQUARE_BAR_TOASTED')) {
    await g.dialog('bar_toasts');
    g.set('SQUARE_BAR_TOASTED');
  }
  if (!g.has('SQUARE_BAR_DUEL_WON')) {
    if (!await g.openPuzzle('P-DUEL')) return g.say('hmurych', 'square.hmurych.wait');
    g.set('SQUARE_BAR_DUEL_WON');
    await g.dialog('bar_confession');
  }
  await takeCork(g);
}

/** Посетитель: до дуэли — разговор с зацепками, потом — своя реплика, в полночь — праздничная. */
const visitor = (g: ScreenGame, who: 'shkoda' | 'folga' | 'bar_guest', dialog: string) =>
  g.has('MIDNIGHT') ? g.say(who, `square.${who}.midnight`)
    : g.has('SQUARE_BAR_DUEL_WON') || g.has('FAIR_SNOWMAN_NOSE') ? g.say(who, `square.${who}.after`) : g.dialog(dialog);

/*
 * Бар «Без пяти» за бирюзовой дверью на площади (спека 2026-12-23-bar-design): зал 2880×1080 с маскарадом «для тех, кто не празднует».
 * Картинки собирает `tools/assets/import_bar.py`. `at` — подошвы в пикселях (у Хмурыча и Шкоды — край стойки);
 * `click`, `approach` — смещения от `at`.
 */
export default defineScreen({
  id: 'bar', district: 'SQUARE',
  background: 'bg_bar', width: 2880, footsteps: 'floor', music: 'mus_square',
  depthScale: { stops: [[790, 0.93], [1060, 1.14]] },
  walkable: [[[70, 1060], [70, 850], [800, 850], [840, 785], [2500, 785], [2540, 810], [2820, 810], [2820, 1060]]],
  blockers: [rect(1205, 785, 190, 38), rect(1750, 785, 150, 34), rect(2010, 800, 235, 62)],
  points: { spawn: [955, 850], spitz_spawn: [1080, 895] },
  arrivals: {
    square: { ksyusha: [955, 850], spitz: [1080, 895] },
    yard: { ksyusha: [2420, 935], spitz: [2346, 975] },
  },
  async onEnter(g) {
    if (g.has('SQUARE_BAR_HEARD') || g.has('MIDNIGHT')) return;
    await g.dialog('bar_quarrel');
    g.set('SQUARE_BAR_HEARD');
  },
  objects: {
    lane_yard: sceneObject({
      at: [2610, 840], click: { size: [240, 76], offset: [0, 38] },
      approach: { at: [-190, 95], face: 'dr' }, enabledIf: 'FACTORY_PRYANYA_RODE',
      exit: { to: { district: 'FACTORY', screen: 'yard' }, side: 'down', when: 'FACTORY_PRYANYA_RODE' },
    }),
    bar_masks: sceneObject({
      at: [400, 790], click: { absolute: true, shape: [[20, 780], [60, 470], [130, 340], [290, 350], [380, 330], [560, 350], [690, 360], [760, 690], [760, 780]] },
      approach: { at: [150, 90], face: 'ul' }, cursor: 'eye',
      onUse: g => g.say('ksyusha', g.has('MIDNIGHT') ? 'square.bar_masks.midnight' : 'square.bar_masks.inspect'),
    }),
    bar_sign: sceneObject({
      at: [1169, 351], click: { size: [150, 140] }, approach: { at: [-20, 500], face: 'ul' }, cursor: 'eye',
      async onInspect(g) {
        await g.say('ksyusha', g.has('MIDNIGHT') ? 'square.bar_sign.midnight' : 'square.bar_sign.inspect');
        if (g.has('SQUARE_TOWN_ORDER')) await encounter(g, 'SQUARE_TOWN_STAMP');
      },
    }),
    bar_clock: sceneObject({
      at: [2011, 296], click: { size: [160, 160] }, approach: { at: [-50, 600], face: 'ur' }, cursor: 'eye',
      async onInspect(g) {
        await g.say('ksyusha', g.has('MIDNIGHT') ? 'square.bar_clock.midnight' : 'square.bar_clock.inspect');
        if (!g.has('EXPRESS_SOLVED')) await encounter(g, 'SQUARE_TOWN_BAR_TIME');
      },
    }),
    bar_stove: sceneObject({
      at: [2288, 750], click: { size: [300, 460] }, approach: { at: [70, 110], face: 'ul' }, cursor: 'eye',
    }),
    bar_crow: sceneObject({
      at: [2710, 775], click: { size: [290, 420] }, approach: { at: [-110, 90], face: 'ur' }, cursor: 'eye',
      onUse: g => g.say('ksyusha', g.has('MIDNIGHT') ? 'square.bar_crow.midnight' : 'square.bar_crow.inspect'),
    }),
    hmurych: sceneObject({
      at: [1595, 543], depthY: 543, scale: 0.775, supported: true,
      sprite: { texture: 'hmurych_idle', ambient: 'ambient.hmurych' },
      click: { size: [308, 346] }, approach: { at: [-130, 305], face: 'ur' }, cursor: 'talk',
      onUse: talkToHmurych,
    }),
    shkoda: sceneObject({
      at: [1871, 550], depthY: 550, scale: 0.7, supported: true,
      sprite: { texture: 'shkoda_idle', ambient: 'ambient.shkoda' },
      click: { size: [180, 185] }, approach: { at: [-135, 310], face: 'ur' }, cursor: 'talk',
      onUse: g => visitor(g, 'shkoda', 'bar_shkoda'),
    }),
    folga: sceneObject({
      at: [1307, 820], scale: 0.86,
      sprite: { texture: 'folga_idle', ambient: 'ambient.folga' },
      click: { size: [190, 440] }, approach: { at: [165, 50], face: 'ul' }, cursor: 'talk',
      onUse: g => visitor(g, 'folga', 'bar_folga'),
    }),
    bar_guest: sceneObject({
      at: [2128, 860], scale: 0.94,
      sprite: { texture: 'bar_guest_idle', ambient: 'ambient.bar_guest' },
      click: { size: [250, 440] }, approach: { at: [-215, 50], face: 'ur' }, cursor: 'talk',
      onUse: g => visitor(g, 'bar_guest', 'bar_guest'),
    }),
    // Плюшевая отсылка от автора: сидит на полу у стойки.
    bar_plush: sceneObject({
      at: [1824, 815], scale: 0.7,
      sprite: { texture: 'prop_bar_plush' },
      click: { size: [165, 205] }, approach: { at: [-150, 55], face: 'ur' }, cursor: 'eye',
      onUse: g => g.has('MIDNIGHT') ? g.say('ksyusha', 'square.bar_plush.midnight') : g.dialog('bar_plush'),
    }),
    to_square: sceneObject({
      at: [952, 748], approach: { at: [0, 60], face: 'ul' }, cursor: 'exit',
      click: { absolute: true, shape: [[850, 748], [850, 420], [880, 310], [952, 262], [1024, 310], [1054, 420], [1054, 748]] },
      exit: { to: { district: 'SQUARE', screen: 'square' }, side: 'up' },
    }),
  },
});
