import { parseTiledMap, type LevelMap } from '../map/parseTiledMap';
import type { ScreenScript } from './types';

/** Карта экрана: встроенная (формат defineScreen) или разобранная из Tiled JSON, который отдаёт `getJson(path)`. */
export function screenMap(sc: ScreenScript, getJson: (path: string) => unknown): LevelMap {
    if (!sc.mapData) return parseTiledMap(getJson(sc.map));
    // Маршруты меняют геометрию хотспотов. Каждый визит начинается с исходных координат.
    return {
        ...sc.mapData,
        hotspots: sc.mapData.hotspots.map(h => ({
            ...h, shape: h.shape.map(p => ({ ...p })), approach: { ...h.approach },
        })),
    };
}
