import type { ScreenGame } from '../../game/scene/types';

/** Свет вернулся: на вход ярмарки, огни, Ника оттаивает и даёт какао и ключ от саней (`docs/QUESTS.md` 2.6–2.7). */
export async function lightsOn(g: ScreenGame): Promise<void> {
  g.sfx('sfx_garland_on');
  await g.goto('FAIR', 'entrance');
  g.set('FAIR_LIT');
  await g.wait(900);
  await g.dialog('fair_nika_thaw');
  g.give('ITEM_COCOA');
  g.give('ITEM_SLEIGH_KEY');
  g.checkpoint();
}
