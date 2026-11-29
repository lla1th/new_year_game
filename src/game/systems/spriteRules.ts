import type { FlagId } from '../data/types';
import type { LevelMap, SpriteDef } from '../map/parseTiledMap';

/** Спрайт виден, если его showIf выставлен (или его нет) и hideIf не выставлен. */
export function isSpriteShown(def: SpriteDef, hasFlag: (f: FlagId) => boolean): boolean {
    if (def.showIf && !hasFlag(def.showIf)) return false;
    if (def.hideIf && hasFlag(def.hideIf)) return false;
    return true;
}

/** Фон экрана: второй фон после его флага (например, ярмарка со светом), иначе основной. */
export function backgroundFor(map: Pick<LevelMap, 'background' | 'backgroundIf'>, hasFlag: (f: FlagId) => boolean): string {
    return map.backgroundIf && hasFlag(map.backgroundIf.flag) ? map.backgroundIf.key : map.background;
}
