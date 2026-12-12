import type { LevelId } from '../data/types';

/** Paused game: music is dimmed to 30 % (AUDIO_DESIGN). */
export const PAUSE_MUSIC_FACTOR = 0.3;

/** 0..1 volume for a 0..100 setting. */
export function effectiveVolume(setting0to100: number, paused: boolean, isMusic: boolean): number {
    const v = Math.min(1, Math.max(0, setting0to100 / 100));
    return paused && isMusic ? v * PAUSE_MUSIC_FACTOR : v;
}

/** Музыка: главное меню, по теме на район (на вокзале — своя у перрона и у экспресса) и праздник после полуночи. */
export const MUSIC_IDS = [
    'mus_menu', 'mus_home', 'mus_chapel', 'mus_square', 'mus_fair', 'mus_factory',
    'mus_station', 'mus_express', 'mus_forest', 'mus_cave', 'mus_finale',
] as const;
export type MusicId = typeof MUSIC_IDS[number];

/** Тема района по умолчанию — если у экрана своя не указана. */
const DISTRICT_MUSIC: Record<LevelId, MusicId> = {
    HOME: 'mus_home', CHAPEL: 'mus_chapel', SQUARE: 'mus_square', FAIR: 'mus_fair', FACTORY: 'mus_factory',
    STATION: 'mus_station', FOREST: 'mus_forest', CAVE: 'mus_cave',
};

const isMusicId = (k: string): k is MusicId => (MUSIC_IDS as readonly string[]).includes(k);

/**
 * Что играет на экране: музыка из описания экрана (`music` в `src/scenes/**`), иначе тема района.
 * После полуночи площадь и дом Ксюши празднуют — там звучит `mus_finale`.
 */
export function musicForScreen(level: LevelId, screenMusic: string | undefined, midnight: boolean): MusicId {
    if (midnight && (level === 'SQUARE' || level === 'HOME')) return 'mus_finale';
    return screenMusic && isMusicId(screenMusic) ? screenMusic : DISTRICT_MUSIC[level];
}

/** Quiet background noise of a district (AUDIO_DESIGN §2), or null. */
export function ambientForLevel(level: LevelId): string | null {
    return ({ FAIR: 'amb_fair', FACTORY: 'amb_factory', STATION: 'amb_station', FOREST: 'amb_forest' } as Partial<Record<LevelId, string>>)[level] ?? null;
}
