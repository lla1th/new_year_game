import type { LevelId } from '../data/types';

/** Paused game: music is dimmed to 30 % (AUDIO_DESIGN). */
export const PAUSE_MUSIC_FACTOR = 0.3;

/** 0..1 volume for a 0..100 setting. */
export function effectiveVolume(setting0to100: number, paused: boolean, isMusic: boolean): number {
    const v = Math.min(1, Math.max(0, setting0to100 / 100));
    return paused && isMusic ? v * PAUSE_MUSIC_FACTOR : v;
}

export type MusicId = 'mus_menu' | 'mus_town' | 'mus_mystery' | 'mus_finale';

/** Музыка района: уютная тема города; тайна — вокзал, лес и пещера. Финал включает сценарий. */
export function musicForLevel(level: LevelId): 'mus_town' | 'mus_mystery' {
    return level === 'STATION' || level === 'FOREST' || level === 'CAVE' ? 'mus_mystery' : 'mus_town';
}

/** Quiet background noise of a district (AUDIO_DESIGN §2), or null. */
export function ambientForLevel(level: LevelId): string | null {
    return ({ FAIR: 'amb_fair', FACTORY: 'amb_factory', STATION: 'amb_station', FOREST: 'amb_forest' } as Partial<Record<LevelId, string>>)[level] ?? null;
}
