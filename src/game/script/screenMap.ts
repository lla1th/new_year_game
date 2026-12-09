import { parseTiledMap, type LevelMap } from '../map/parseTiledMap';
import type { ScreenScript } from './types';

/** Карта экрана: встроенная (формат defineScreen) или разобранная из Tiled JSON, который отдаёт `getJson(path)`. */
export function screenMap(sc: ScreenScript, getJson: (path: string) => unknown): LevelMap {
    return sc.mapData ?? parseTiledMap(getJson(sc.map));
}
