import type { FlagId, LevelId } from '../data/types';
import type { Vec2 } from '../nav/geometry';

export const SHADOW_FLAGS = ['SQUARE_SHADOW_SEEN', 'FAIR_SHADOW_SEEN', 'FACTORY_SHADOW_SEEN', 'STATION_SHADOW_SEEN', 'FOREST_SHADOW_SEEN'] as const;

/**
 * «Призрак М.» — тень Марата. На каждом из пяти экранов он один раз за визит выглядывает из-за укрытия во весь
 * рост (чуть выше Ксюши на той же глубине) и стоит так `SHADOW_WINDOW_MS` — столько у игрока есть, чтобы кликнуть.
 * Не успела — он прячется и выглянет снова, когда Ксюша вернётся на этот экран. Пять пойманных — секретная ачивка
 * `shadow` и комикс о том, как М. сам расследовал заморозку (`docs/COMICS.md` §10).
 */
export const SHADOW_WINDOW_MS = 10_000;
/** Высота текстуры М. (432 px, фигура ≈ 410) при масштабе глубины 1: Ксюша (кадр 384) ему примерно по плечо. */
export const SHADOW_HEIGHT = 440;

export interface ShadowSighting {
    level: LevelId;
    screen: string;
    flag: FlagId;
    /** Через сколько мс после того, как укрытие попало в кадр, он выглядывает. */
    delay: number;
    spots: readonly ShadowSpot[];
}

export interface ShadowSpot {
    /** Подошвы в позе «выглянул». Масштаб — по таблице глубины экрана, как у Ксюши. */
    feet: Vec2;
    /** Откуда выходит: X подошв, пока он целиком за укрытием. */
    fromX: number;
    opacity?: number;
    /** Край укрытия: всё, что дальше `cover` в сторону `fromX`, спрятано. */
    cover: number;
    /** Ниже этой линии его заслоняет передний план (бордюр, сугроб). */
    bottom?: number;
}

const SIGHTINGS: readonly ShadowSighting[] = [
    { level: 'SQUARE', screen: 'square', flag: 'SQUARE_SHADOW_SEEN', delay: 3500, spots: [
        // Из-за дома справа от арки на вокзал; красный почтовый ящик у лавочки Пингвина.
        { feet: { x: 1262, y: 722 }, fromX: 1470, cover: 1346 },
        { feet: { x: 2498, y: 742 }, fromX: 2700, cover: 2574 },
    ] },
    { level: 'FAIR', screen: 'backyard', flag: 'FAIR_SHADOW_SEEN', delay: 3000, spots: [
        // Из-за правой шторы шатра, над сундуком.
        { feet: { x: 1612, y: 778 }, fromX: 1830, cover: 1702 },
    ] },
    { level: 'FACTORY', screen: 'storage', flag: 'FACTORY_SHADOW_SEEN', delay: 3500, spots: [
        // Из-за правого косяка морозильной двери, в проходе к окну.
        { feet: { x: 900, y: 772 }, fromX: 670, cover: 800 },
    ] },
    { level: 'STATION', screen: 'platform', flag: 'STATION_SHADOW_SEEN', delay: 3000, spots: [
        // Из-за кассы — в просвет между ней и столбом навеса.
        { feet: { x: 236, y: 830 }, fromX: 470, cover: 330 },
    ] },
    { level: 'FOREST', screen: 'path', flag: 'FOREST_SHADOW_SEEN', delay: 2500, spots: [
        // Из-за толстого ствола на развилке, справа.
        { feet: { x: 1292, y: 700 }, fromX: 1500, cover: 1374 },
    ] },
];

export function shadowSighting(level: LevelId, screen: string): ShadowSighting | undefined {
    return SIGHTINGS.find(sighting => sighting.level === level && sighting.screen === screen);
}

export function shadowCount(state: { hasFlag(flag: FlagId): boolean }): number {
    return SHADOW_FLAGS.filter(flag => state.hasFlag(flag)).length;
}
