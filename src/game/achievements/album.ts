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
    const fresh = earnedIds(state).filter(id => !album.unlocked.includes(id));
    if (!fresh.length) return [];
    album.unlocked = ACHIEVEMENT_IDS.filter(id => album.unlocked.includes(id) || fresh.includes(id));
    album.fresh = [...album.fresh, ...fresh];
    album.toasts = [...album.toasts, ...fresh];
    saveAchievements(album.unlocked, storage);
    return fresh;
}

export function markSeen(id: string): void {
    album.fresh = album.fresh.filter(x => x !== id);
}
