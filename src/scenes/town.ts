import type { ScreenGame } from '../game/scene/types';
import type { FlagId, ClueId } from '../game/data/types';

type SceneFlag = Extract<FlagId, `SQUARE_TOWN_${string}` | 'CAVE_PLAN_READ' | 'CAVE_PICTURES_READ'>;

/** Короткие встречи не расходуют предметы и не закрывают основной путь. */
export async function encounter(g: ScreenGame, flag: SceneFlag) {
  if (g.has(flag) || g.has('MIDNIGHT')) return;
  await g.dialog(flag.toLowerCase().replace(/^square_/, ''));
  g.set(flag);
  if ((flag === 'SQUARE_TOWN_BAR_TIME' || flag === 'SQUARE_TOWN_RAIL_TIME') &&
      g.has('SQUARE_TOWN_BAR_TIME') && g.has('SQUARE_TOWN_RAIL_TIME') && !g.has('SQUARE_TOWN_COMPARE')) {
    await g.dialog('town_compare');
    g.set('SQUARE_TOWN_COMPARE');
  }
  g.checkpoint();
}

export function townLeads(has: (flag: FlagId) => boolean, clue: (id: ClueId) => boolean) {
  if (!has('SQUARE_REACHED') || has('MIDNIGHT')) return [];
  const keys: string[] = [];
  if (!has('EXPRESS_SOLVED')) {
    if (!has('FAIR_LIT')) keys.push('town.lead.fair');
    if (!clue('CLUE_STAR_HAIR')) keys.push('town.lead.tree');
    else if (!has('SQUARE_TOWN_PRESS')) keys.push(has('STATION_TURNSTILE_OPEN') ? 'town.lead.press' : 'town.lead.hair');
    if (!has('SQUARE_TOWN_BAR_TIME')) keys.push('town.lead.bar');
    if (!has('SQUARE_TOWN_RAIL_TIME')) keys.push('town.lead.rail');
    if (has('SQUARE_TOWN_COMPARE')) keys.push('town.lead.time');
  }
  if (has('FAIR_LIT') && !has('SQUARE_TOWN_THANKS')) {
    keys.push(has('SQUARE_TOWN_DELIVERED') ? 'town.lead.thanks' : has('SQUARE_TOWN_BATCH') ? 'town.lead.delivery'
      : has('SQUARE_TOWN_STAMP') ? (has('FACTORY_PRYANYA_RODE') ? 'town.lead.batch' : 'town.lead.wait')
      : has('SQUARE_TOWN_ORDER') ? 'town.lead.stamp' : 'town.lead.order');
  }
  if (!has('CAVE_DONE') && !has('SQUARE_POND_INVITED')) {
    const next = [
      ['SQUARE_POST_STARTED', 'locals'], ['SQUARE_POST_SORTED', 'sort'],
      ['SQUARE_PRESS_SOURCE', 'source'], ['SQUARE_POND_TRACKS', 'tracks'],
      ['SQUARE_POND_SCARF', 'scarf'], ['SQUARE_POND_PAIR', 'pair'],
      ['SQUARE_PRESS_PRINTED', 'print'],
    ] as const;
    keys.push('town.lead.' + (next.find(([flag]) => !has(flag))?.[1] ?? 'invite'));
  }
  return keys;
}
