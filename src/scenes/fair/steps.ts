import type { ScreenGame } from '../../game/scene/types';

/** Свет вернулся: ролик «Свет на ярмарке», вход ярмарки, огни, Ксюша подходит к оттаявшей Нике, та даёт какао и ключ от саней (`docs/QUESTS.md` 2.6–2.7). */
export async function lightsOn(g: ScreenGame): Promise<void> {
  await g.cutscene('fair_lights');
  await g.goto('FAIR', 'entrance');
  g.set('FAIR_LIT');
  await g.wait(1400);   // Ксюша входит у карусели: видно, как та трогается
  // Ксюша подходит к Нике (точка подхода из `entrance.ts`: [466, 774] + [129, 42]) и только потом говорит с ней.
  await g.walkTo([595, 816]);
  g.face('ul');
  await g.dialog('fair_nika_thaw');
  await collectNikaGifts(g);
  g.checkpoint();
}

/** Сначала ключ, чтобы игрок мог освободить место у саней и вернуться за какао. */
export async function collectNikaGifts(g: ScreenGame): Promise<boolean> {
  const key = !g.has('SLEIGH_MOVED') && !g.has('FACTORY_RECONCILED') && !g.hasItem('ITEM_SLEIGH_KEY');
  const cocoa = !g.has('FACTORY_MARM_COCOA') && !g.hasItem('ITEM_COCOA');
  if (!key && !cocoa) return false;
  if ((key && !g.giveOnce('ITEM_SLEIGH_KEY')) || (cocoa && !g.giveOnce('ITEM_COCOA'))) {
    await g.say('ksyusha', 'common.pickup_inventory_full');
  }
  return true;
}
