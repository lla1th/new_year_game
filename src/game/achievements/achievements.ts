import type { FlagId } from '../data/types';
import { SHADOW_FLAGS } from '../systems/shadowSightings';
import { SUSPECT_IDS, flagOf } from '../../puzzles/logic/case';

/**
 * Ачивки и комиксы Альбома (`docs/COMICS.md`). Ачивка выводится из прогресса игры (флаги), поэтому
 * сохранение не меняется. Открытые ачивки помнятся отдельно от сохранения (`SaveService.loadAchievements`):
 * новая игра не закрывает уже открытые комиксы.
 *
 * Тексты: `ach.<id>.title`, `ach.<id>.how` (как получить), `comic.<id>.title`, `comic.<id>.date`,
 * `comic.<id>.<1–4>` (подпись к панели). Картинка комикса — одна страница 2×2: `assets/img/comics/<id>.webp`.
 */
export interface Achievement {
    id: string;
    /** Секретная: пока не открыта, в Альбоме не видно, как её получить. */
    secret: boolean;
    earned(state: { hasFlag(f: FlagId): boolean }): boolean;
}

const flag = (f: FlagId) => (state: { hasFlag(f: FlagId): boolean }) => state.hasFlag(f);

/** Порядок = порядок в Альбоме (примерно по ходу игры). */
export const ACHIEVEMENTS: readonly Achievement[] = [
    { id: 'alarm', secret: false, earned: flag('HOME_SPITZ_FREED') },
    { id: 'tangerine', secret: true, earned: flag('HOME_TANGERINE_EATEN') },
    { id: 'snail', secret: false, earned: flag('CHAPEL_BRIEFED') },
    { id: 'cocoa', secret: false, earned: flag('FAIR_LIT') },
    { id: 'gallery', secret: true, earned: flag('FAIR_GALLERY_RECORD') },
    { id: 'gingerbread', secret: false, earned: flag('FACTORY_RECONCILED') },
    { id: 'pie', secret: true, earned: s => SUSPECT_IDS.some(id => s.hasFlag(flagOf('ACCUSED', id))) },
    { id: 'train', secret: false, earned: flag('EXPRESS_SOLVED') },
    { id: 'decor', secret: false, earned: flag('SQUARE_STAR_LIT') },
    { id: 'shadow', secret: true, earned: s => SHADOW_FLAGS.every(f => s.hasFlag(f)) },
    { id: 'bowl', secret: false, earned: flag('CAVE_DONE') },
    { id: 'newyear', secret: false, earned: flag('GAME_COMPLETED') },
];

export const ACHIEVEMENT_IDS = ACHIEVEMENTS.map(a => a.id);

export function earnedIds(state: { hasFlag(f: FlagId): boolean }): string[] {
    return ACHIEVEMENTS.filter(a => a.earned(state)).map(a => a.id);
}

/** Сколько панелей в комиксе (страница 2×2). */
export const COMIC_PANELS = 4;

export const comicImage = (id: string) => `${import.meta.env.BASE_URL}assets/img/comics/${id}.webp`;
