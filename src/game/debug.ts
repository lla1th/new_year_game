import type { FlagId, ItemId, LevelId, PartId } from './data/types';
import { gameState } from '../state/gameState';
import { refreshLevel, startLevel } from './controller';

/** Debug mode is on when the page URL has `?debug=1`. */
export function isDebug(search: string = typeof location !== 'undefined' ? location.search : ''): boolean {
    return new URLSearchParams(search).get('debug') === '1';
}

/** `?puppet=1`: show Ksyusha as a puppet of placeholder rectangles even before the parts are drawn. */
export function forcePuppet(search: string = typeof location !== 'undefined' ? location.search : ''): boolean {
    return new URLSearchParams(search).get('puppet') === '1';
}

/** Debug panel actions (spec §12: jump to any level, give items and flags). */
export function debugGotoLevel(level: LevelId): void {
    startLevel(level);
}

export function debugGiveItem(item: ItemId): void {
    gameState.addItem(item);
    refreshLevel();
}

export function debugSetFlag(flag: FlagId): void {
    gameState.setFlag(flag);
    refreshLevel();
}

export function debugGivePart(part: PartId): void {
    gameState.addPart(part);
    refreshLevel();
}
