import type { FlagId, LevelId } from '../data/types';

export const SHADOW_FLAGS = ['SQUARE_SHADOW_SEEN', 'FAIR_SHADOW_SEEN', 'FACTORY_SHADOW_SEEN', 'STATION_SHADOW_SEEN', 'FOREST_SHADOW_SEEN'] as const;

export interface ShadowSighting {
    level: LevelId;
    screen: string;
    flag: FlagId;
    delay: number;
    duration: number;
    fromRight: boolean;
    y: number;
}

const SIGHTINGS: readonly ShadowSighting[] = [
    { level: 'SQUARE', screen: 'square', flag: 'SQUARE_SHADOW_SEEN', delay: 4700, duration: 2450, fromRight: true, y: 430 },
    { level: 'FAIR', screen: 'backyard', flag: 'FAIR_SHADOW_SEEN', delay: 3400, duration: 2250, fromRight: false, y: 390 },
    { level: 'FACTORY', screen: 'storage', flag: 'FACTORY_SHADOW_SEEN', delay: 5200, duration: 2000, fromRight: true, y: 475 },
    { level: 'STATION', screen: 'platform', flag: 'STATION_SHADOW_SEEN', delay: 3850, duration: 1800, fromRight: false, y: 440 },
    { level: 'FOREST', screen: 'path', flag: 'FOREST_SHADOW_SEEN', delay: 2900, duration: 1550, fromRight: true, y: 360 },
];

export function shadowSighting(level: LevelId, screen: string): ShadowSighting | undefined {
    return SIGHTINGS.find(sighting => sighting.level === level && sighting.screen === screen);
}

export function shadowCount(state: { hasFlag(flag: FlagId): boolean }): number {
    return SHADOW_FLAGS.filter(flag => state.hasFlag(flag)).length;
}
