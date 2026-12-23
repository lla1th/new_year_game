import type { FlagId } from '../../game/data/types';
import type { ScreenGame } from '../../game/scene/types';
import type { SuspectId } from '../../puzzles/logic/case';

type Gossip = { id: string; who: readonly SuspectId[]; seen: FlagId; when?: FlagId; until: FlagId };

/** Разговоры пассажиров между собой. `until` — после этого вывода сценка уже противоречила бы делу. */
export const GOSSIPS: readonly Gossip[] = [
  { id: 'express_gossip_tail', who: ['fifa', 'peacock'], seen: 'EXP_GOSSIP_TAIL', until: 'EXPRESS_LINK_CRY' },
  { id: 'express_gossip_ice', who: ['samovarova', 'plombir'], seen: 'EXP_GOSSIP_ICE', when: 'EXPRESS_LINK_STAIN', until: 'EXPRESS_LINK_SNOW' },
  { id: 'express_gossip_hat', who: ['ledenchik', 'fifa'], seen: 'EXP_GOSSIP_HAT', when: 'EXPRESS_LINK_POUR', until: 'EXPRESS_LINK_THEFT' },
  { id: 'express_gossip_key', who: ['peacock', 'plombir'], seen: 'EXP_GOSSIP_KEY', when: 'EXPRESS_LINK_CRY', until: 'EXPRESS_VISITS_DONE' },
  { id: 'express_gossip_all', who: ['samovarova', 'fifa', 'peacock', 'plombir', 'ledenchik'], seen: 'EXP_GOSSIP_ALL', when: 'EXPRESS_LINK_THEFT', until: 'EXPRESS_VISITS_DONE' },
];

/** Клик по пассажиру сначала застаёт его за разговором с соседом. */
export async function gossip(g: ScreenGame, who: SuspectId): Promise<boolean> {
  const scene = GOSSIPS.find(item => item.who.includes(who) && !g.has(item.seen) && !g.has(item.until) && (!item.when || g.has(item.when)));
  if (!scene) return false;
  await g.dialog(scene.id);
  g.set(scene.seen);
  g.checkpoint();
  return true;
}
