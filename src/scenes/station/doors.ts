import { talkToPrompter } from './gromovSteps';
import type { FlagId, ItemId } from '../../game/data/types';
import type { SceneObjectDef } from '../../game/scene/types';
import type { ScreenGame } from '../../game/scene/types';

/** Запертые купе экспресса: три задачи, предметы которых переходят из одной в другую (`docs/CASE_FILE.md` §5.6). */
type Cabin = 'peacock' | 'plombir' | 'fifa';

const DOORS: Record<Cabin, { open: FlagId; seen: FlagId; key: ItemId; sfx: string }> = {
  peacock: { open: 'EXP_DOOR_PEACOCK', seen: 'EXP_SEEN_PEACOCK', key: 'ITEM_PEACOCK_KEY', sfx: 'sfx_door_creak' },
  plombir: { open: 'EXP_DOOR_PLOMBIR', seen: 'EXP_SEEN_PLOMBIR', key: 'ITEM_HEATER', sfx: 'sfx_thaw' },
  fifa: { open: 'EXP_DOOR_FIFA', seen: 'EXP_SEEN_FIFA', key: 'ITEM_CANDY_KEY', sfx: 'sfx_door_creak' },
};

async function unlock(g: ScreenGame, cabin: Cabin): Promise<void> {
  const { open, key, sfx } = DOORS[cabin];
  if (g.has(open)) return g.wrongItem();
  if (cabin === 'peacock') {
    g.take(key);
    g.set('EXP_PEACOCK_UNLOCKED');
    g.sfx('sfx_click');
    g.checkpoint();
    await g.say('ksyusha', 'station.doors.peacock.stuck');
    return talkToPrompter(g);
  }
  g.take(key); g.set(open);
  g.sfx(sfx);
  g.checkpoint();
  await g.say('ksyusha', `station.doors.${cabin}.open`);
  await g.goto('STATION', cabin);
}

async function locked(g: ScreenGame, cabin: Cabin): Promise<void> {
  await g.say('ksyusha', `station.doors.${cabin}.locked`);
  if (!g.has(DOORS[cabin].seen)) { g.set(DOORS[cabin].seen); g.checkpoint(); }
}

/** У Белопера ключ отпирает замок, но дверь ещё держит суфлёр. */
export function cabinDoor(cabin: Cabin, inspectKey: string): Pick<SceneObjectDef, 'exit' | 'onUse' | 'onInspect' | 'onItem' | 'cursor'> {
  const { open, key } = DOORS[cabin];
  const tryLock = (joke: string) => async (g: ScreenGame) => g.has(open) ? g.wrongItem() : g.say('ksyusha', joke);
  return {
    cursor: 'exit',
    exit: { to: { district: 'STATION', screen: cabin }, side: 'up', when: open },
    async onUse(g) {
      if (g.has(open)) await g.goto('STATION', cabin);
      else if (cabin === 'peacock' && g.has('EXP_PEACOCK_UNLOCKED')) await talkToPrompter(g);
      else if (g.hasItem(key)) await unlock(g, cabin);
      else await locked(g, cabin);
    },
    onInspect(g) {
      if (g.has(open)) return g.say('ksyusha', inspectKey);
      if (cabin === 'peacock' && g.has('EXP_PEACOCK_UNLOCKED')) {
        return g.say('ksyusha', g.has('EXP_GROMOV_HEARD') ? 'station.doors.peacock.held' : 'station.doors.peacock.stuck');
      }
      return locked(g, cabin);
    },
    onItem: {
      ...(cabin === 'plombir' ? { ITEM_COCOA: tryLock('station.doors.plombir.cocoa') } : {}),
      ...(cabin === 'fifa' ? { ITEM_CANE: tryLock('station.doors.fifa.cane'), ITEM_PEACOCK_KEY: tryLock('station.doors.fifa.peacock_key') } : {}),
      [key]: (g: ScreenGame) => unlock(g, cabin),
    },
  };
}

/** Находка, которую можно взять один раз. */
export function pickUp(item: ItemId, taken: FlagId, line: string) {
  const take = async (g: ScreenGame) => {
    if (g.has(taken)) return;
    if (!g.giveOnce(item)) return g.say('ksyusha', 'common.pickup_inventory_full');
    g.set(taken);
    g.checkpoint();
    await g.say('ksyusha', line);
  };
  return { onUse: take, onInspect: take };
}

export async function fillBucket(g: ScreenGame): Promise<void> {
  if (!g.hasItem('ITEM_BUCKET')) return g.say('ksyusha', 'station.doors.snow.look');
  g.take('ITEM_BUCKET'); g.give('ITEM_BUCKET_SNOW'); g.set('EXP_BUCKET_FILLED');
  g.checkpoint();
  await g.say('ksyusha', 'station.doors.snow.taken');
}

/** Пломбир остужает ноги и отдаёт то, что ещё нужно: ключ маркиза и талую воду. */
export async function coolPlombir(g: ScreenGame): Promise<void> {
  if (!g.has('EXP_DOOR_PEACOCK') && !g.has('EXP_DOOR_PLOMBIR') && !g.hasSpace()) {
    return g.say('ksyusha', 'common.pickup_inventory_full');
  }
  await g.say('plombir', 'station.doors.plombir.bliss');
  g.take('ITEM_BUCKET_SNOW'); g.set('EXP_PLOMBIR_COOLED');
  if (!g.has('EXP_DOOR_PEACOCK')) g.give('ITEM_PEACOCK_KEY');
  if (!g.has('EXP_DOOR_PLOMBIR')) g.give('ITEM_BUCKET_WATER');
  g.checkpoint();
  if (!g.has('EXP_DOOR_PEACOCK')) await g.say('plombir', 'station.doors.plombir.key');
  if (!g.has('EXP_DOOR_PLOMBIR')) {
    await g.say('plombir', 'station.doors.plombir.water');
    await g.say('ksyusha', 'station.doors.plombir.water_reply');
  }
}

export async function boilWater(g: ScreenGame): Promise<void> {
  await g.say('samovarova', 'station.doors.samovarova.water');
  await g.say('ksyusha', 'station.doors.samovarova.where');
  g.take('ITEM_BUCKET_WATER'); g.give('ITEM_HEATER'); g.set('EXP_HEATER_GOT');
  g.checkpoint();
  await g.say('samovarova', 'station.doors.samovarova.heater');
}

/** Есть и трость, и форма ключа: Шпиц вылизывает ключ. */
async function carveKey(g: ScreenGame): Promise<void> {
  if (!g.hasItem('ITEM_CANE') || !g.has('EXP_KEY_SHAPE')) return;
  await g.say('ksyusha', 'station.doors.candy.ask');
  await g.say('spitz', 'station.doors.candy.work');
  g.take('ITEM_CANE'); g.give('ITEM_CANDY_KEY'); g.set('EXP_CANDY_KEY');
  g.sfx('sfx_solve');
  g.checkpoint();
  await g.say('ksyusha', 'station.doors.candy.done');
}

export async function giveFeather(g: ScreenGame): Promise<void> {
  await g.say('fifa', 'station.doors.fifa.feather');
  g.take('ITEM_FEATHER'); g.set('EXP_KEY_SHAPE');
  g.checkpoint();
  await g.say('spitz', 'station.doors.fifa.shape');
  await carveKey(g);
}

export async function swapCane(g: ScreenGame): Promise<void> {
  g.take('ITEM_ICICLE'); g.give('ITEM_CANE'); g.set('EXP_CANE_TAKEN');
  g.checkpoint();
  if (g.has('EXP_AWAY_LEDENCHIK')) await g.say('ksyusha', 'station.doors.cane.swap_alone');
  else {
    await g.say('ksyusha', 'station.doors.cane.swap');
    await g.say('ledenchik', 'station.doors.cane.mint');
  }
  await carveKey(g);
}
