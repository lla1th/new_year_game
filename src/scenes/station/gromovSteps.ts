import type { ScreenGame } from '../../game/scene/types';
import type { SuspectId } from '../../puzzles/logic/case';

/** Цепочка к суфлёру Громову: пароль — его имя, и назвать его должен маркиз (`docs/CASE_FILE.md` §5.7). */

export async function gromovDoor(g: ScreenGame): Promise<void> {
  if (g.has('EXP_GROMOV_OPEN')) return g.goto('STATION', 'gromov');
  // Дело закрыто без него (старое сохранение): маркиз уже не поможет.
  if (g.has('EXPRESS_VERDICT')) return g.say('gromov', 'station.gromov.late');
  if (g.has('EXP_GROMOV_NAME')) return g.dialog('express_gromov_named');
  if (g.has('EXP_GROMOV_HEARD')) return g.say('gromov', 'station.gromov.again');
  await g.dialog('express_gromov_door');
  g.set('EXP_GROMOV_HEARD');
  g.checkpoint();
}

export async function takeList(g: ScreenGame): Promise<void> {
  if (!g.has('EXP_GROMOV_HEARD') || g.has('EXPRESS_VERDICT')) return g.say('ksyusha', 'station.passenger_list.inspect');
  g.give('ITEM_PASSENGER_LIST'); g.set('EXP_GROMOV_LIST');
  g.checkpoint();
  await g.say('ksyusha', 'station.passenger_list.taken');
}

export async function steamList(g: ScreenGame): Promise<void> {
  await g.dialog('express_gromov_steam');
  g.take('ITEM_PASSENGER_LIST'); g.set('EXP_GROMOV_NAME');
  g.sfx('sfx_solve');
  g.checkpoint();
}

export async function takeFoil(g: ScreenGame): Promise<void> {
  if (g.has('EXP_GROMOV_FOIL')) return g.say('ksyusha', 'station.candy_table.empty');
  if (!g.has('EXP_GROMOV_TRADE') || g.has('EXPRESS_VERDICT')) return g.say('ksyusha', 'station.candy_table.inspect');
  g.give('ITEM_FOIL'); g.set('EXP_GROMOV_FOIL');
  g.checkpoint();
  await g.say('ksyusha', 'station.candy_table.taken');
}

export async function tradeFoil(g: ScreenGame): Promise<void> {
  await g.dialog('express_gromov_lipstick');
  g.take('ITEM_FOIL'); g.give('ITEM_LIPSTICK'); g.set('EXP_GROMOV_LIPSTICK');
  g.checkpoint();
}

export async function signSaucer(g: ScreenGame): Promise<void> {
  await g.dialog('express_gromov_saucer');
  g.take('ITEM_LIPSTICK'); g.set('EXP_GROMOV_OPEN');
  g.checkpoint();
  await g.goto('STATION', 'gromov');
}

/** Маркиз и Фифа заговаривают о Громове сами, когда до них дошла очередь. */
export async function askAboutGromov(g: ScreenGame, who: SuspectId): Promise<void> {
  const step = who === 'peacock' && g.has('EXP_GROMOV_NAME') && !g.has('EXP_GROMOV_TOLD') ? ['express_gromov_told', 'EXP_GROMOV_TOLD'] as const
    : who === 'peacock' && g.has('EXP_GROMOV_HEARD') && !g.has('EXP_GROMOV_NAME') && !g.has('EXP_GROMOV_ASKED') ? ['express_gromov_ask', 'EXP_GROMOV_ASKED'] as const
      : who === 'fifa' && g.has('EXP_GROMOV_TOLD') && !g.has('EXP_GROMOV_TRADE') ? ['express_gromov_trade', 'EXP_GROMOV_TRADE'] as const : undefined;
  if (!step) return;
  await g.dialog(step[0]);
  g.set(step[1]);
  g.checkpoint();
}
