import { reactive } from 'vue';
import { loadAchievements, saveAchievements } from '../../state/SaveService';
import { ACHIEVEMENT_IDS, earnedIds } from './achievements';
import type { FlagId } from '../data/types';

/** Открытые ачивки (переживают новую игру) и точка «новое» на вкладке Альбома. */
export const album = reactive({
    unlocked: loadAchievements(ACHIEVEMENT_IDS),
    /** Открыты, но ещё не просмотрены в Альбоме. */
    fresh: [] as string[],
    /** Ачивки, о которых ещё не показан тост. */
    toasts: [] as string[],
});

/**
 * Добавляет в Альбом ачивки, заработанные в текущем прогрессе. Возвращает только новые (для тоста);
 * порядок — как в ACHIEVEMENTS.
 */
export function unlockEarned(state: { hasFlag(f: FlagId): boolean }, storage?: Storage): string[] {
    return unlockIds(earnedIds(state), storage);
}

/** Открывает указанные ачивки (неизвестные id игнорируются). Возвращает только новые. */
export function unlockIds(ids: readonly string[], storage?: Storage): string[] {
    const fresh = ACHIEVEMENT_IDS.filter(id => ids.includes(id) && !album.unlocked.includes(id));
    if (!fresh.length) return [];
    album.unlocked = ACHIEVEMENT_IDS.filter(id => album.unlocked.includes(id) || fresh.includes(id));
    album.fresh = [...album.fresh, ...fresh];
    album.toasts = [...album.toasts, ...fresh];
    saveAchievements(album.unlocked, storage);
    return fresh;
}

/** Закрывает все ачивки (для debug-панели). */
export function lockAll(storage?: Storage): void {
    album.unlocked = [];
    album.fresh = [];
    album.toasts = [];
    saveAchievements([], storage);
}

export function markSeen(id: string): void {
    album.fresh = album.fresh.filter(x => x !== id);
}
