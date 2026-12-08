import { GAME_HEIGHT } from '../data/types';
import type { Vec2 } from '../nav/geometry';

interface ForegroundPart {
    /** Опорная линия декорации в координатах карты. */
    depth: number;
    /** Границы вырезки в координатах карты. Правая и нижняя границы не входят в слой. */
    bounds?: readonly [left: number, top: number, right: number, bottom: number];
}

// Учитываем основание декорации, а не последний непрозрачный пиксель тени или снега.
const PARTS: Readonly<Record<string, readonly ForegroundPart[]>> = {
    fg_apartment: [{ depth: 899 }],          // кромка и подлокотник между опорами sofa_spitz_edge и sofa_spitz_rug
    fg_street_home: [{ depth: 950 }],        // фонарь у дома
    fg_chapel: [{ depth: 795 }],             // кромка верстака
    fg_square: [
        { depth: 994, bounds: [16, 427, 223, 1017] },      // основание фонаря около (87, 994)
        { depth: 1054, bounds: [4042, 813, 4320, 1064] },  // ножка лавки около (4096, 1054)
    ],
    fg_fair_entrance: [{ depth: 775 }],      // бортик тира перед зазывалой
    fg_fair_backyard: [{ depth: 1060 }],     // нижняя левая ель
    fg_factory_hall: [{ depth: 742 }],       // конвейер перед Мармеладычем
    fg_factory_storage: [{ depth: 930 }],    // бочка перед стеллажом
    fg_station: [{ depth: 910, bounds: [715, 683, 963, 925] }], // основание стойки около (805, 910)
    fg_train_dining: [{ depth: 1055 }],      // нижний правый столик
    fg_forest: [{ depth: 1050 }],            // нижние ветки ели
    fg_cave: [{ depth: 1050 }],              // выступ у края пещеры
};

export function foregroundParts(key: string): readonly ForegroundPart[] {
    return PARTS[key] ?? [{ depth: GAME_HEIGHT }];
}

export function isInFrontOfPoint(part: ForegroundPart, point: Vec2, actorDepth: number): boolean {
    if (part.depth <= actorDepth) return false;
    if (!part.bounds) return true;
    const [left, top, right, bottom] = part.bounds;
    return point.x >= left && point.x < right && point.y >= top && point.y < bottom;
}
