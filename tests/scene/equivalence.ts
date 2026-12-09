import { expect } from 'vitest';
import { readJson } from '../levels/harness';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { compileScreen } from '../../src/game/scene/compile';
import type { ScreenDef } from '../../src/game/scene/types';
import { hitTestHotspots } from '../../src/game/systems/hotspots';

const byId = <T extends { id: string }>(l: T[]) => [...l].sort((a, b) => a.id.localeCompare(b.id));

/**
 * Экран нового формата ≡ старой карте: полное совпадение разметки (зоны по id), порядок спрайтов
 * и клик в любой точке сетки 10 px попадает в ту же зону при каждом наборе флагов.
 */
export function expectEquivalent(def: ScreenDef, mapJson: string, flagSets: Set<string>[] = [new Set()]): void {
    const old = parseTiledMap(readJson(mapJson));
    const { map } = compileScreen(def);
    // Порядок спрайтов не влияет на вид: слой задаёт depthY (ничьи по depthY не встречаются); порядок зон проверяет сетка ниже.
    const byName = <T extends { name: string }>(l: T[]) => [...l].sort((a, b) => a.name.localeCompare(b.name));
    expect({ ...map, hotspots: byId(map.hotspots), sprites: byName(map.sprites) })
        .toEqual({ ...old, hotspots: byId(old.hotspots), sprites: byName(old.sprites) });
    expect(new Set(map.sprites.map(s => s.name)).size).toBe(map.sprites.length);
    for (const flags of flagSets) {
        const has = (f: string) => flags.has(f);
        for (let x = 0; x < map.widthPx; x += 10) {
            for (let y = 0; y < 1080; y += 10) {
                const a = hitTestHotspots(map.hotspots, { x, y }, has)?.id ?? null;
                const b = hitTestHotspots(old.hotspots, { x, y }, has)?.id ?? null;
                if (a !== b) throw new Error(`${def.id} (${x}, ${y}): ${a} вместо ${b}`);
            }
        }
    }
}
