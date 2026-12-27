import type { FlagId } from '../../game/data/types';
import type { BanterDef } from '../../game/scene/types';

/** Короткий разговор пары над головами: [кто, ключ]. Полную сценку даёт клик (`gossip.ts`). */
const LINES = {
  EXP_AT_TAIL: ['fifa', 'peacock_tail', 'fifa', 'peacock_tail', 'fifa', 'peacock_tail'],
  EXP_AT_ICE: ['plombir_ice', 'samovarova_ice', 'plombir_ice', 'samovarova_ice', 'plombir_ice'],
  EXP_AT_HAT: ['fifa_hat', 'ledenchik_hat', 'fifa_hat', 'ledenchik_hat', 'fifa_hat', 'ledenchik_hat'],
  EXP_AT_KEY: ['peacock_key', 'plombir_key', 'peacock_key', 'plombir_key', 'peacock_key'],
  EXP_AT_ALL: ['samovarova_all', 'fifa_all', 'plombir', 'peacock', 'ledenchik_all'],
} satisfies Partial<Record<FlagId, string[]>>;

export const banter = (...scenes: (keyof typeof LINES)[]): BanterDef[] => scenes.map(when => ({
  when, lines: LINES[when].map((name, i) => [name, `banter.${when}.${i + 1}`]),
}));
