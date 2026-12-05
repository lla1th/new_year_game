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
    pose: 'peek' | 'watch' | 'walk';
    feet: Vec2;
    height: number;
    fromX: number;
    opacity?: number;
    /** The part of the background visible past a corner, curtain or window frame. */
    opening: { left: number; right: number; top?: number; bottom?: number };
}

const SIGHTINGS: readonly ShadowSighting[] = [
    { level: 'SQUARE', screen: 'square', flag: 'SQUARE_SHADOW_SEEN', delay: 4700, duration: 2450, spots: [
        // The figure crosses the alleys behind the buildings on either half of the panorama.
        { pose: 'walk', feet: { x: 952, y: 668 }, height: 106, fromX: 742, opacity: 0.78, opening: { left: 792, right: 907 } },
        { pose: 'walk', feet: { x: 2431, y: 668 }, height: 106, fromX: 2588, opacity: 0.78, opening: { left: 2479, right: 2547 } },
    ] },
    { level: 'FAIR', screen: 'backyard', flag: 'FAIR_SHADOW_SEEN', delay: 3400, duration: 2800, spots: [
        // The gap between the stall curtain and the puppet stage.
        { pose: 'peek', feet: { x: 1295, y: 726 }, height: 186, fromX: 1371, opening: { left: 1250, right: 1301 } },
    ] },
    { level: 'FACTORY', screen: 'storage', flag: 'FACTORY_SHADOW_SEEN', delay: 5200, duration: 3300, spots: [
        // The lower right pane of the frosted window.
        { pose: 'watch', feet: { x: 1166, y: 545 }, height: 87, fromX: 1166, opening: { left: 1134, right: 1204, top: 457, bottom: 537 } },
    ] },
    { level: 'STATION', screen: 'platform', flag: 'STATION_SHADOW_SEEN', delay: 3850, duration: 2100, spots: [
        // The gaps by the ticket booth and by the newspaper kiosk.
        { pose: 'walk', feet: { x: 812, y: 812 }, height: 184, fromX: 594, opening: { left: 635, right: 770 } },
        { pose: 'walk', feet: { x: 2055, y: 787 }, height: 173, fromX: 1830, opening: { left: 1900, right: 2070 } },
    ] },
    { level: 'FOREST', screen: 'path', flag: 'FOREST_SHADOW_SEEN', delay: 2900, duration: 3000, spots: [
        // The spruce on the left side of the middle trail.
        { pose: 'peek', feet: { x: 789, y: 659 }, height: 170, fromX: 721, opening: { left: 788, right: 862 } },
    ] },
];

export function shadowSighting(level: LevelId, screen: string): ShadowSighting | undefined {
    return SIGHTINGS.find(sighting => sighting.level === level && sighting.screen === screen);
}

export function shadowCount(state: { hasFlag(flag: FlagId): boolean }): number {
    return SHADOW_FLAGS.filter(flag => state.hasFlag(flag)).length;
}
