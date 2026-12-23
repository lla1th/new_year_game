import { defineScreen, sceneObject, rect } from '../../game/scene/define';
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

/*
 * Бар «Без пяти» за бирюзовой дверью на площади (спека 2026-12-23-bar-design). Графика временная: `docs/fix/BAR_CHATGPT.md`.
 * `at` — подошвы в пикселях (у Хмурыча и Шкоды — край стойки); `click`, `approach` — смещения от `at`.
 */
export default defineScreen({
  id: 'bar', district: 'SQUARE',
  background: 'bg_bar', footsteps: 'floor', music: 'mus_square',
  depthScale: { stops: [[860, 0.96], [1060, 1.14]] },
  walkable: [[[70, 1060], [70, 868], [1850, 885], [1850, 1060]]],
  blockers: [rect(560, 868, 175, 30)],
  points: { spawn: [260, 930], spitz_spawn: [380, 975] },
  arrivals: { square: { ksyusha: [260, 930], spitz: [380, 975] } },
  async onEnter(g) {
    if (g.has('SQUARE_BAR_HEARD') || g.has('MIDNIGHT')) return;
    await g.dialog('bar_quarrel');
    g.set('SQUARE_BAR_HEARD');
  },
  objects: {
    bar_sign: sceneObject({
      at: [445, 382], click: { size: [160, 160] }, approach: { at: [0, 530], face: 'ul' }, cursor: 'eye',
    }),
    bar_clock: sceneObject({
      at: [1410, 300], click: { size: [160, 160] }, approach: { at: [30, 610], face: 'ul' }, cursor: 'eye',
    }),
    bar_stove: sceneObject({
      at: [1665, 836], click: { size: [300, 500] }, approach: { at: [-90, 90], face: 'ur' }, cursor: 'eye',
    }),
    hmurych: sceneObject({
      at: [990, 602], depthY: 602, scale: 0.92, supported: true,
      sprite: { texture: 'hmurych_idle', ambient: 'ambient.hmurych' },
      click: { size: [270, 370] }, approach: { at: [-20, 318], face: 'ur' }, cursor: 'talk',
      onUse: talkToHmurych,
    }),
    shkoda: sceneObject({
      at: [1270, 612], depthY: 612, scale: 0.62, supported: true,
      sprite: { texture: 'shkoda_idle', ambient: 'ambient.shkoda' },
      click: { size: [190, 170] }, approach: { at: [-40, 308], face: 'ur' }, cursor: 'talk',
      onUse: g => g.has('MIDNIGHT') ? g.say('shkoda', 'square.shkoda.midnight') : g.dialog('bar_shkoda'),
    }),
    folga: sceneObject({
      at: [645, 895], scale: 0.82,
      sprite: { texture: 'folga_idle', ambient: 'ambient.folga' },
      click: { size: [210, 410] }, approach: { at: [165, 30], face: 'ul' }, cursor: 'talk',
      onUse: g => g.has('MIDNIGHT') ? g.say('folga', 'square.folga.midnight') : g.dialog('bar_folga'),
    }),
    to_square: sceneObject({
      at: [206, 836], approach: { at: [0, 54], face: 'ul' }, cursor: 'exit',
      click: { absolute: true, shape: [[84, 836], [84, 400], [120, 310], [206, 268], [292, 310], [328, 400], [328, 836]] },
      exit: { to: { district: 'SQUARE', screen: 'square' }, side: 'left' },
    }),
  },
});
