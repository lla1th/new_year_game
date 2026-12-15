import type { ClueId, FlagId, ItemId, LevelId, PartId } from './data/types';
import { gameState } from '../state/gameState';
import { refreshLevel, startLevel } from './controller';
import { ACHIEVEMENT_IDS } from './achievements/achievements';
import { lockAll, unlockIds } from './achievements/album';
import { applyDebugStage, type DebugStage } from './debugStages';
import { saveGame } from '../state/SaveService';

/** Debug mode is on when the page URL has `?debug=1`. */
export function isDebug(search: string = typeof location !== 'undefined' ? location.search : ''): boolean {
    return new URLSearchParams(search).get('debug') === '1';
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

export function debugGiveClue(clue: ClueId): void {
    gameState.addClue(clue);
    refreshLevel();
}

export function debugGivePart(part: PartId): void {
    gameState.addPart(part);
    refreshLevel();
}

/** Открыть ачивку (или все) в Альбоме без прохождения; тост покажется как при обычном получении. */
export function debugUnlockAchievement(id: string | 'ALL'): void {
    unlockIds(id === 'ALL' ? ACHIEVEMENT_IDS : [id]);
}

export function debugLockAchievements(): void {
    lockAll();
}

/** Собрать состояние начала этапа и сохранить его (уровень запускает App через `play`, как «Продолжить»). */
export function debugPrepareStage(id: string): DebugStage {
    const stage = applyDebugStage(gameState, id);
    saveGame(gameState.toSaveData());
    return stage;
}
