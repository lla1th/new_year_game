import type { FlagId, LevelId } from '../data/types';
import type { Vec2 } from '../nav/geometry';

export const SHADOW_FLAGS = ['SQUARE_SHADOW_SEEN', 'FAIR_SHADOW_SEEN', 'FACTORY_SHADOW_SEEN', 'STATION_SHADOW_SEEN', 'FOREST_SHADOW_SEEN'] as const;

export interface ShadowSighting {
    level: LevelId;
    screen: string;
    flag: FlagId;
    delay: number;
    duration: number;
    spots: readonly ShadowSpot[];
}

export interface ShadowSpot {
    feet: Vec2;
    height: number;
    fromX: number;
    opacity?: number;
    /** The part of the background visible past the edge of the cover. */
    opening: { left: number; right: number; bottom?: number };
}

const SIGHTINGS: readonly ShadowSighting[] = [
    { level: 'SQUARE', screen: 'square', flag: 'SQUARE_SHADOW_SEEN', delay: 4700, duration: 2450, spots: [
        // The house at the bend in the alley and the red post box.
        { feet: { x: 924, y: 658 }, height: 98, fromX: 949, opacity: 0.82, opening: { left: 862, right: 914 } },
        { feet: { x: 2585, y: 715 }, height: 94, fromX: 2610, opacity: 0.82, opening: { left: 2524, right: 2575 } },
    ] },
    { level: 'FAIR', screen: 'backyard', flag: 'FAIR_SHADOW_SEEN', delay: 3400, duration: 2800, spots: [
        // The gap between the stall curtain and the puppet stage.
        { feet: { x: 1319, y: 724 }, height: 164, fromX: 1359, opening: { left: 1247, right: 1301 } },
    ] },
    { level: 'FACTORY', screen: 'storage', flag: 'FACTORY_SHADOW_SEEN', delay: 5200, duration: 3300, spots: [
        // The left edge of the timber post between the corridor and the cold-room door.
        { feet: { x: 236, y: 735 }, height: 160, fromX: 278, opening: { left: 149, right: 222 } },
    ] },
    { level: 'STATION', screen: 'platform', flag: 'STATION_SHADOW_SEEN', delay: 3850, duration: 2100, spots: [
        // Left edge of the ticket booth, right edge of the newspaper kiosk.
        { feet: { x: 350, y: 817 }, height: 166, fromX: 396, opening: { left: 275, right: 336 } },
        { feet: { x: 1890, y: 788 }, height: 172, fromX: 1840, opening: { left: 1901, right: 1970, bottom: 777 } },
    ] },
    { level: 'FOREST', screen: 'path', flag: 'FOREST_SHADOW_SEEN', delay: 2900, duration: 3000, spots: [
        // The left edge of the trunk against the distant lights.
        { feet: { x: 91, y: 620 }, height: 148, fromX: 135, opening: { left: 23, right: 82 } },
    ] },
];

export function shadowSighting(level: LevelId, screen: string): ShadowSighting | undefined {
    return SIGHTINGS.find(sighting => sighting.level === level && sighting.screen === screen);
}

export function shadowCount(state: { hasFlag(flag: FlagId): boolean }): number {
    return SHADOW_FLAGS.filter(flag => state.hasFlag(flag)).length;
}
