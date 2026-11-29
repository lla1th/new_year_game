import type { FlagId } from '../data/types';
import type { SpriteDef } from '../map/parseTiledMap';

/** Оттенок инея на замёрзших (`docs/ART_BIBLE.md` §1.2). */
export const FROST_TINT = 0xbfe3f2;

/** Персонаж замёрз, пока не выставлен его флаг разморозки (флаг из сохранения тоже считается). */
export function isFrozen(def: SpriteDef, hasFlag: (f: FlagId) => boolean): boolean {
    return def.frozenUntil !== undefined && !hasFlag(def.frozenUntil);
}
