import { GAME_HEIGHT } from '../data/types';

interface ForegroundPart {
    /** Опорная линия декорации в координатах карты. */
    depth: number;
    /** Диапазон X, если в одном PNG лежат декорации с разной глубиной. */
    columns?: readonly [left: number, right: number];
}

// Учитываем основание декорации, а не последний непрозрачный пиксель тени или снега.
const PARTS: Readonly<Record<string, readonly ForegroundPart[]>> = {
    fg_apartment: [{ depth: 899 }],          // кромка и подлокотник между опорами sofa_spitz_edge и sofa_spitz_rug
    fg_street_home: [{ depth: 950 }],        // фонарь у дома
    fg_chapel: [{ depth: 795 }],             // кромка верстака
    fg_square: [
        { depth: 1005, columns: [0, 1920] },    // фонарь слева
        { depth: 1035, columns: [1920, 4320] }, // скамейка справа
    ],
    fg_fair_entrance: [{ depth: 775 }],      // бортик тира перед зазывалой
    fg_fair_backyard: [{ depth: 1060 }],     // нижняя левая ель
    fg_factory_hall: [{ depth: 742 }],       // конвейер перед Мармеладычем
    fg_factory_storage: [{ depth: 930 }],    // бочка перед стеллажом
    fg_station: [{ depth: 912 }],            // стойка турникета
    fg_train_dining: [{ depth: 1055 }],      // нижний правый столик
    fg_forest: [{ depth: 1050 }],            // нижние ветки ели
    fg_cave: [{ depth: 1050 }],              // выступ у края пещеры
};

export function foregroundParts(key: string): readonly ForegroundPart[] {
    return PARTS[key] ?? [{ depth: GAME_HEIGHT }];
}
