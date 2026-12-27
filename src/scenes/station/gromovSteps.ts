import type { ScreenGame } from '../../game/scene/types';

/** Цепочка к суфлёру Громову: пароль — его имя, и назвать его должен маркиз (`docs/CASE_FILE.md` §5.7). */

export async function talkToPrompter(g: ScreenGame): Promise<void> {
  if (g.has('EXP_GROMOV_BOOK')) {
    if (g.has('EXPRESS_SOLVED')) return g.say('gromov', 'express.gromov.after');
    await g.openTalk('gromov');
    return;
  }
  // Дело закрыто без него (старое сохранение): маркиз уже не поможет.
  if (g.has('EXPRESS_VERDICT')) return g.say('gromov', 'station.gromov.late');
  if (g.has('EXP_GROMOV_NAME')) return g.dialog('express_gromov_named');
  if (g.has('EXP_GROMOV_HEARD')) return g.say('gromov', 'station.gromov.again');
  await g.dialog('express_gromov_door');
  g.set('EXP_GROMOV_HEARD');
  g.checkpoint();
}

export async function takeList(g: ScreenGame): Promise<void> {
  if (!g.has('EXP_GROMOV_HEARD') || g.has('EXPRESS_VERDICT')) {
    if (!g.has('EXP_LIST_SEEN') && !g.has('EXPRESS_VERDICT')) {
      g.set('EXP_LIST_SEEN');
      g.checkpoint();
    }
    return g.say('ksyusha', 'station.passenger_list.inspect');
  }
  if (!g.giveOnce('ITEM_PASSENGER_LIST')) return g.say('ksyusha', 'common.pickup_inventory_full');
  g.set('EXP_GROMOV_LIST');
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
  if (!g.giveOnce('ITEM_FOIL')) return g.say('ksyusha', 'common.pickup_inventory_full');
  g.set('EXP_GROMOV_FOIL');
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
  g.take('ITEM_LIPSTICK'); g.set('EXP_GROMOV_READY');
  g.checkpoint();
  await g.goto('STATION', 'corridor_rear');
}

export async function admitGuests(g: ScreenGame): Promise<void> {
  if (!g.has('EXP_GROMOV_READY') || g.has('EXP_GROMOV_OPEN')) return;
  await g.play('express_beloper_knock');
  g.set('EXP_GROMOV_OPEN');
  g.set('EXP_DOOR_PEACOCK');
  g.checkpoint();
  await g.goto('STATION', 'peacock');
}
