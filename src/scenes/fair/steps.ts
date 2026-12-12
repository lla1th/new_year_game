import type { ScreenGame } from '../../game/scene/types';

/** Свет вернулся: ролик «Свет на ярмарке», вход ярмарки, огни, Ксюша подходит к оттаявшей Нике, та даёт какао и ключ от саней (`docs/QUESTS.md` 2.6–2.7). */
export async function lightsOn(g: ScreenGame): Promise<void> {
  await g.cutscene('fair_lights');
  await g.goto('FAIR', 'entrance');
  g.set('FAIR_LIT');
  // Ксюша подходит к Нике (точка подхода из `entrance.ts`: [486, 795] + [129, 21]) и только потом говорит с ней.
  await g.walkTo([615, 816]);
  g.face('ul');
  await g.dialog('fair_nika_thaw');
  g.give('ITEM_COCOA');
  g.give('ITEM_SLEIGH_KEY');
  g.checkpoint();
}
