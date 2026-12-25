import type { FlagId, ItemId } from '../../game/data/types';
import type { ScreenGame } from '../../game/scene/types';

/*
 * Загадка «Что обещал Кондитер»: четыре вещи из прошлогоднего вечера. Пряня вспоминает по каждой кусочек поездки,
 * и после трёх воспоминаний Ксюша может догадаться про сани (`square/sleigh.ts`).
 * Имена флагов `*_GONE` остались от прежних мест находок: они есть в сохранениях.
 */
export const GIFTS = {
  ITEM_GIFT_BELL: { gone: 'SQUARE_GIFT_BELL_GONE', memory: 'FACTORY_MEM_BELL', reply: 'factory.pryanya.bell' },
  ITEM_GIFT_STAR: { gone: 'FAIR_GIFT_STAR_GONE', memory: 'FACTORY_MEM_STAR', reply: 'factory.pryanya.star' },
  ITEM_GIFT_WHEEL: { gone: 'FACTORY_GIFT_WHEEL_GONE', memory: 'FACTORY_MEM_WHEEL', reply: 'factory.pryanya.wheel' },
  ITEM_GIFT_HAT: { gone: 'FAIR_GIFT_HAT_GONE', memory: 'FACTORY_MEM_HAT', reply: 'factory.pryanya.hat' },
} as const satisfies Partial<Record<ItemId, { gone: FlagId; memory: FlagId; reply: string }>>;
export type GiftItem = keyof typeof GIFTS;

const MEMORIES_NEEDED = 3;
const memories = (g: ScreenGame) => Object.values(GIFTS).filter(({ memory }) => g.has(memory)).length;

/** Воспоминаний хватает, чтобы понять, что обещал Кондитер. */
export const promiseGuessed = (g: ScreenGame): boolean => memories(g) >= MEMORIES_NEEDED;

export async function collectGift(g: ScreenGame, item: GiftItem, reply: string): Promise<void> {
  const { gone } = GIFTS[item];
  if (!g.has('FACTORY_PRYANYA_HEARD') || g.has('FACTORY_RECONCILED') || g.has(gone)) return;
  g.give(item);
  if (!g.hasItem(item)) return g.say('ksyusha', 'common.pickup_inventory_full');
  g.set(gone);
  g.checkpoint();
  await g.say('ksyusha', reply);
}

/** Пряня узнаёт вещь, вспоминает и оставляет её себе. */
export async function rememberGift(g: ScreenGame, item: GiftItem): Promise<void> {
  if (!g.has('FACTORY_PRYANYA_HEARD') || g.has('FACTORY_RECONCILED') || !g.hasItem(item)) return;
  const { memory, reply } = GIFTS[item];
  g.take(item);
  g.set(memory);
  g.checkpoint();
  await g.say('pryanya', reply);
  if (memories(g) === 2) await g.say('pryanya', g.has('FACTORY_MEM_HAT') ? 'factory.memory.hat' : 'factory.memory.ride');
  if (memories(g) === MEMORIES_NEEDED) await g.say('ksyusha', 'factory.pryanya.almost');
}

/** Старые сохранения: руль и колпак Пряня мог получить до того, как появились воспоминания. */
export function migrateGivenGifts(g: ScreenGame): void {
  if (!g.has('FACTORY_PRYANYA_HEARD') || g.has('FACTORY_RECONCILED')) return;
  for (const [item, { gone, memory }] of Object.entries(GIFTS)) {
    if (g.has(gone) && !g.hasItem(item as GiftItem) && !g.has(memory)) g.set(memory);
  }
}
