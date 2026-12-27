import type { LevelId } from '../data/types';

export type MapPoint = [x: number, y: number];

/** Размер рисунка карты; все точки ниже — в его пикселях. */
export const MAP_SIZE = { width: 1774, height: 887 } as const;

/** Входы в районы. */
export const PLACES: Record<LevelId, MapPoint> = {
    HOME: [325, 443],
    CHAPEL: [750, 280],
    SQUARE: [780, 565],
    FAIR: [1085, 755],
    FACTORY: [635, 798],
    STATION: [455, 222],
    FOREST: [1375, 465],
    CAVE: [1628, 226],
};

const westSide: MapPoint[] = [[701, 555], [645, 535], [609, 502], [601, 455]];
const stationApproach: MapPoint[] = [[579, 406], [601, 365], [572, 320], [514, 270]];
const southStreet: MapPoint[] = [[754, 616], [754, 672]];

export interface MapRoute { origin: LevelId; destination: LevelId; points: MapPoint[] }

/** Основные дороги. Переулки соединяют только свои конечные точки. */
export const ROUTES: readonly MapRoute[] = [
    { origin: 'SQUARE', destination: 'HOME', points: [...westSide, [527, 448], [428, 447]] },
    { origin: 'SQUARE', destination: 'CHAPEL', points: [[858, 542], [914, 497], [927, 452], [890, 409], [828, 365], [765, 329]] },
    { origin: 'SQUARE', destination: 'STATION', points: [[737, 518], [681, 475], [627, 445], ...stationApproach] },
    { origin: 'SQUARE', destination: 'FACTORY', points: [...southStreet, [737, 740], [700, 779]] },
    { origin: 'SQUARE', destination: 'FAIR', points: [...southStreet, [799, 722], [875, 747], [984, 754]] },
    { origin: 'SQUARE', destination: 'FOREST', points: [[875, 561], [955, 524], [1042, 490], [1153, 477], [1255, 475], [1326, 472]] },
    { origin: 'FOREST', destination: 'CAVE', points: [[1415, 418], [1460, 372], [1523, 334], [1539, 280], [1555, 241]] },
];

export const LANES: readonly MapRoute[] = [
    { origin: 'FACTORY', destination: 'FAIR', points: [[703, 809], [778, 791], [871, 785], [967, 766]] },
];

export const BAR_DOOR: MapPoint = [476, 445];
export const BAR_PATH: MapPoint[] = [PLACES.SQUARE, ...westSide, BAR_DOOR];
export const SERVICE_PATH: MapPoint[] = [BAR_DOOR, [551, 460], [590, 530], [653, 581], [710, 646], [718, 738], PLACES.FACTORY];

const same = (a: MapPoint, b: MapPoint) => a[0] === b[0] && a[1] === b[1];

/** Дорога от района к корню дерева (площади). */
function toSquare(from: LevelId): MapPoint[] {
    const road = ROUTES.find(route => route.destination === from);
    if (!road) return [PLACES[from]];
    return [PLACES[from], ...[...road.points].reverse(), ...toSquare(road.origin)];
}

/** Путь фигурки из района в район. Общий участок дорог проходим только до развилки. */
export function walkPath(from: LevelId, to: LevelId, lanes: readonly MapRoute[] = LANES): MapPoint[] {
    for (const lane of lanes) {
        if (lane.origin === from && lane.destination === to) return [PLACES[from], ...lane.points, PLACES[to]];
        if (lane.destination === from && lane.origin === to) return [PLACES[from], ...[...lane.points].reverse(), PLACES[to]];
    }
    const there = toSquare(from), back = toSquare(to);
    let fork = there[there.length - 1];
    while (there.length && back.length && same(there[there.length - 1], back[back.length - 1])) {
        fork = there.pop()!;
        back.pop();
    }
    return [...there, fork, ...back.reverse()];
}

const lengthOf = (path: MapPoint[]) => path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);

/** Сколько бежать: около секунды, дальний путь чуть дольше. */
export const walkMs = (path: MapPoint[]) => Math.min(1500, 550 + lengthOf(path) * 0.7);

/** Точка на доле `t` (0…1) пути и куда смотрит фигурка: 1 — вправо, -1 — влево. */
export function pointAlong(path: MapPoint[], t: number): { at: MapPoint; facing: 1 | -1 } {
    let left = lengthOf(path) * Math.min(1, Math.max(0, t));
    let facing: 1 | -1 = 1;
    for (let i = 1; i < path.length; i++) {
        const [x, y] = path[i - 1], dx = path[i][0] - x, dy = path[i][1] - y;
        const step = Math.hypot(dx, dy);
        if (dx !== 0) facing = dx > 0 ? 1 : -1;
        if (left <= step && step > 0) return { at: [x + dx * left / step, y + dy * left / step], facing };
        left -= step;
    }
    return { at: path[path.length - 1], facing };
}
