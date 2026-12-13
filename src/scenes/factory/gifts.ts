import type { FlagId, ItemId } from '../../game/data/types';
import type { ScreenGame } from '../../game/scene/types';

export async function collectGift(g: ScreenGame, item: ItemId, gone: FlagId, reply: string): Promise<void> {
  if (!g.has('FACTORY_PRYANYA_HEARD') || g.has('FACTORY_RECONCILED') || g.has(gone)) return;
  g.give(item);
  if (!g.hasItem(item)) return g.say('ksyusha', 'common.pickup_inventory_full');
  g.set(gone);
  g.checkpoint();
  await g.say('ksyusha', reply);
}
