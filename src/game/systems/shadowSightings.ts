import type { FlagId, LevelId } from '../data/types';
import type { Polygon, Vec2 } from '../nav/geometry';

export const SHADOW_FLAGS = ['SQUARE_SHADOW_SEEN', 'FAIR_SHADOW_SEEN', 'FACTORY_SHADOW_SEEN', 'STATION_SHADOW_SEEN', 'FOREST_SHADOW_SEEN'] as const;

/**
 * «Призрак М.» — тень Марата. На каждом из пяти экранов он один раз за визит выглядывает из-за укрытия
 * и остаётся видим в пределах `SHADOW_WINDOW_MS` — столько у игрока есть, чтобы кликнуть.
 * Не успела — он прячется и выглянет снова, когда Ксюша вернётся на этот экран. Пять пойманных — секретная ачивка
 * `shadow` и комикс о том, как М. сам расследовал заморозку (`docs/COMICS.md` §10).
 */
export const SHADOW_WINDOW_MS = 10_000;
/** Высота исходного кадра при масштабе глубины 1. */
export const SHADOW_HEIGHT = 432;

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
    /** Сторона укрытия относительно подошв. Без контура также служит вертикальной отсечкой. */
    cover: number;
    foreground?: {
        /** Проём вокруг укрытия в координатах игрового фона. */
        opening: Polygon;
        /** Насколько дальше за укрытием начинается движение при масштабе 1. */
        travel: number;
    };
}

const SIGHTINGS: readonly ShadowSighting[] = [
    { level: 'SQUARE', screen: 'square', flag: 'SQUARE_SHADOW_SEEN', delay: 3500, spots: [
        // Мостовая у балюстрады вокзального проезда и у цветочницы перед почтовым ящиком.
        { feet: { x: 1312, y: 741 }, cover: 1364 },
        { feet: { x: 2492, y: 763 }, cover: 2548 },
    ] },
    { level: 'FAIR', screen: 'backyard', flag: 'FAIR_SHADOW_SEEN', delay: 3000, spots: [
        // На снегу между сундуком и правой шторой шатра.
        { feet: { x: 1652, y: 795 }, cover: 1710 },
    ] },
    { level: 'FACTORY', screen: 'storage', flag: 'FACTORY_SHADOW_SEEN', delay: 3500, spots: [
        // Из-за деревянного косяка и выступающего каменного основания.
        {
            feet: { x: 885, y: 703 }, cover: 850,
            foreground: {
                travel: 172,
                opening: [
                    { x: 894, y: 300 }, { x: 1100, y: 300 }, { x: 1100, y: 765 },
                    { x: 730, y: 765 }, { x: 730, y: 718 }, { x: 907, y: 716 },
                    { x: 924, y: 713 }, { x: 923, y: 642 }, { x: 918, y: 634 },
                    { x: 908, y: 631 }, { x: 907, y: 585 }, { x: 902, y: 578 }, { x: 894, y: 575 },
                ],
            },
        },
    ] },
    { level: 'STATION', screen: 'platform', flag: 'STATION_SHADOW_SEEN', delay: 3000, spots: [
        // На мостовой между кассой и столбом навеса.
        { feet: { x: 280, y: 869 }, cover: 344 },
    ] },
    { level: 'FOREST', screen: 'path', flag: 'FOREST_SHADOW_SEEN', delay: 2500, spots: [
        // Из-за правой стороны ствола и заснеженных ветвей у корней.
        {
            feet: { x: 1443, y: 641 }, cover: 1414,
            foreground: {
                travel: 172,
                opening: [
                    { x: 1450, y: 380 }, { x: 1580, y: 380 }, { x: 1580, y: 720 },
                    { x: 1310, y: 720 }, { x: 1310, y: 675 }, { x: 1415, y: 659 },
                    { x: 1456, y: 650 }, { x: 1493, y: 633 }, { x: 1497, y: 623 },
                    { x: 1487, y: 608 }, { x: 1483, y: 593 }, { x: 1471, y: 580 },
                    { x: 1466, y: 567 }, { x: 1454, y: 552 }, { x: 1449, y: 540 },
                    { x: 1445, y: 501 }, { x: 1443, y: 469 },
                ],
            },
        },
    ] },
];

export function shadowSighting(level: LevelId, screen: string): ShadowSighting | undefined {
    return SIGHTINGS.find(sighting => sighting.level === level && sighting.screen === screen);
}

export function shadowCount(state: { hasFlag(flag: FlagId): boolean }): number {
    return SHADOW_FLAGS.filter(flag => state.hasFlag(flag)).length;
}
