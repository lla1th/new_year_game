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

/**
 * Комиксы — спойлеры сюжета: смотреть их можно только после прохождения игры (ачивка `newyear`,
 * флаг `GAME_COMPLETED`). Открытые ачивки помнятся между прохождениями, поэтому в новой игре комиксы
 * остаются открытыми. До этого ачивки выдаются как обычно, но без картинок и названий комиксов.
 */
export const COMICS_KEY = 'newyear';
export const comicsOpen = (): boolean => album.unlocked.includes(COMICS_KEY);

/**
 * Скрыта ли секретная ачивка: пока она не получена и игра не пройдена. После прохождения Альбом
 * подсказывает, как получить оставшиеся секретные ачивки (их можно добрать в новой игре).
 */
export const secretHidden = (a: { id: string; secret: boolean }): boolean =>
    a.secret && !album.unlocked.includes(a.id) && !comicsOpen();

/** Снять отметки «новое» (страница ачивок просмотрена, а комиксы ещё закрыты). */
export function markAllSeen(): void {
    album.fresh = [];
}

export function markSeen(id: string): void {
    album.fresh = album.fresh.filter(x => x !== id);
}
