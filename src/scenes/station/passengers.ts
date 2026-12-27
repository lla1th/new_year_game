import type { FlagId, PuzzleId } from '../../game/data/types';
import type { SceneObjectDef, ScreenGame } from '../../game/scene/types';
import type { SuspectId } from '../../puzzles/logic/case';
import { stageOf } from '../../puzzles/logic/expressBoard';
import { flagOf, SUSPECT_IDS } from '../../puzzles/logic/case';
import { boilWater, coolPlombir, giveFeather, swapCane } from './doors';
import { gossip, GOSSIPS } from './gossip';
import { signSaucer, steamList, tradeFoil } from './gromovSteps';

/** Пассажиры экспресса: где они сейчас и что с ними можно делать — одинаково в любом вагоне. */

type Placement = Pick<ScreenGame, 'has' | 'set' | 'clear'>;

/** Кто в сценке встаёт со своего обычного места. */
const LEAVES: Record<string, readonly SuspectId[]> = {
  EXP_AT_TAIL: ['peacock'],
  EXP_AT_ICE: ['samovarova', 'plombir'],
  EXP_AT_HAT: ['fifa', 'ledenchik'],
  EXP_AT_KEY: ['peacock', 'plombir'],
  EXP_AT_ALL: ['samovarova', 'fifa', 'ledenchik'],
};
/** Финал с подарками: у этих троих там свои места. */
const FINALE: readonly SuspectId[] = ['samovarova', 'fifa', 'ledenchik'];

const awayFlag = (who: SuspectId) => `EXP_AWAY_${who.toUpperCase()}` as FlagId;

/** Первая непрослушанная сценка ждёт Ксюшу; когда всё услышано, пассажиры остаются там, где разговаривали последними. */
function currentScene(g: Pick<Placement, 'has'>) {
  // Пока маркиз идёт к двери, не ставим его вторым экземпляром у купе Пломбира.
  if (g.has('EXP_GROMOV_READY') && !g.has('EXP_GROMOV_OPEN')) return undefined;
  if (g.has('EXPRESS_VERDICT')) return undefined;
  // После раннего признания Фифы остальные могут ещё скрывать свои проделки.
  const open = GOSSIPS.filter(item => !g.has(item.until) && (!item.when || g.has(item.when))
    && (item.at !== 'EXP_AT_ALL' || stageOf(flag => g.has(flag)) === 'visits'));
  return open.find(item => !g.has(item.seen)) ?? open.at(-1);
}

/** После разговора компания может смениться при следующем переходе между вагонами. */
export function passengerPlaces(has: ScreenGame['has'], next = false) {
  const scene = next ? currentScene({ has }) : GOSSIPS.find(item => has(item.at));
  const corridor = scene?.at === 'EXP_AT_ICE' ? 'corridor'
    : scene?.at === 'EXP_AT_HAT' || scene?.at === 'EXP_AT_KEY' ? 'corridor_rear' : undefined;
  const away = corridor && scene ? LEAVES[scene.at] : [];
  const groups: { room: string; people: (SuspectId | 'gromov')[] }[] = [
    { room: 'dining', people: SUSPECT_IDS.filter(id => !away.includes(id)) },
  ];
  if (corridor) groups.push({ room: corridor, people: [...away] });
  if (has('EXP_GROMOV_LEFT')) {
    const atTable = next ? scene?.at === 'EXP_AT_ALL' : has('EXP_AT_GROMOV');
    if (atTable) groups[0].people.push('gromov');
    else groups.push({ room: 'peacock', people: ['gromov'] });
  }
  return groups;
}

/** Расставляет пассажиров. Вызывается при входе в вагон, пока шторка закрыта: на глазах у Ксюши никто не исчезает. */
export function movePassengers(g: Placement): void {
  const scene = currentScene(g);
  const away = scene ? LEAVES[scene.at] : g.has('EXPRESS_BODY_MOVED') ? FINALE : [];
  const put = (flag: FlagId, on: boolean) => { if (g.has(flag) !== on) { if (on) g.set(flag); else g.clear(flag); } };
  for (const item of GOSSIPS) put(item.at, item === scene);
  put('EXP_AT_GROMOV', scene?.at === 'EXP_AT_ALL' && g.has('EXP_GROMOV_LEFT'));
  for (const who of SUSPECT_IDS) put(awayFlag(who), away.includes(who));
}

/** Пассажир: разговор с соседом, первый расспрос, дальше — меню тем с пунктом «Спросить о находке». */
const suspect = (id: SuspectId) => async (g: ScreenGame) => {
  if (g.has('EXPRESS_BRYUZGIN_THAWED')) return g.say(id, `express.${id}.after`);
  if (await gossip(g, id)) return;
  const asked = flagOf('ASKED', id);
  if (!g.has(asked)) {
    await g.dialog(`express_ask_${id}`);
    g.set(asked);
  }
  const talk = await g.openTalk(id);
  if (talk === 'evidence') await g.openPuzzle(`P-ASK-${id.toUpperCase()}` as PuzzleId);
  g.checkpoint();
};

const ITEMS: Record<SuspectId, SceneObjectDef['onItem']> = {
  samovarova: { ITEM_BUCKET_WATER: boilWater, ITEM_PASSENGER_LIST: steamList },
  fifa: { ITEM_FEATHER: giveFeather, ITEM_FOIL: tradeFoil },
  plombir: { ITEM_BUCKET_SNOW: coolPlombir },
  peacock: { ITEM_LIPSTICK: signSaucer },
  // Трость остаётся у столика, даже когда Леденчик ушёл.
  ledenchik: { ITEM_ICICLE: g => g.has('EXP_AWAY_LEDENCHIK') ? g.say('ksyusha', 'station.doors.cane.table') : swapCane(g) },
};

/** Разговор, осмотр и передача предметов: где бы пассажир ни стоял. */
export function passenger(id: SuspectId): Pick<SceneObjectDef, 'cursor' | 'onUse' | 'onInspect' | 'onItem'> {
  return { cursor: 'talk', onUse: suspect(id), onInspect: g => g.say('ksyusha', `station.${id}.inspect`), onItem: ITEMS[id] };
}
