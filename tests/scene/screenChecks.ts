import { compileScreen } from '../../src/game/scene/compile';
import type { ScreenDef } from '../../src/game/scene/types';
import { NavGrid } from '../../src/game/nav/NavGrid';
import { pointInPolygon, type Vec2 } from '../../src/game/nav/geometry';
import { hitTestHotspots } from '../../src/game/systems/hotspots';

/**
 * Смысловые проверки экрана нового формата (спека §9): то, что компилятор и типы не ловят.
 * Возвращает список проблем (пустой — всё в порядке); в каждой назван объект.
 * `cutsceneSprites` — имена, которые катсцены экрана ищут через scene.getSprite.
 */
export function checkScreen(def: ScreenDef, opts: { cutsceneSprites?: string[] } = {}): string[] {
    const problems: string[] = [];
    const { map } = compileScreen(def);
    const grid = new NavGrid(map.walkable, map.blockers, 16, map.widthPx, 1080);

    for (const h of map.hotspots) {
        if (!grid.isWalkable(h.approach)) {
            problems.push(`объект «${h.id}»: подход (${h.approach.x}, ${h.approach.y}) не внутри walkable (или в основании другого объекта)`);
        }
    }

    for (const h of map.hotspots) {
        // Центр зоны: среднее вершин — для коробок это центр; для ломаных форм берём первую точку внутри.
        const c = centerOf(h.shape);
        if (!c) continue;
        // Условия объекта считаем выполненными, чтобы он был виден.
        // В финале и в сценках экспресса обычные места ушедших пассажиров пустые.
        const moved = h.enabledIf === 'EXPRESS_BODY_MOVED' || h.enabledIf?.startsWith('EXP_AT_');
        const has = (f: string) => f === h.enabledIf || moved === true && f.startsWith('EXP_AWAY_');
        const hit = hitTestHotspots(map.hotspots, c, has);
        if (hit && hit.id !== h.id) problems.push(`объект «${h.id}»: центр клика (${Math.round(c.x)}, ${Math.round(c.y)}) перекрыт объектом «${hit.id}»`);
    }

    const spawn = map.points.spawn;
    if (spawn) {
        for (const h of map.hotspots) {
            if (!grid.isWalkable(h.approach)) continue; // уже названо выше
            if (!reachable(grid, spawn, h.approach)) problems.push(`объект «${h.id}»: подход недостижим из spawn`);
        }
    }

    const names = new Set(map.sprites.map(s => s.name));
    for (const n of opts.cutsceneSprites ?? []) {
        if (!names.has(n)) problems.push(`катсцена ищет спрайт «${n}», которого нет на экране ${def.id}`);
    }
    return problems;
}

function centerOf(shape: Vec2[]): Vec2 | null {
    const c = { x: shape.reduce((s, p) => s + p.x, 0) / shape.length, y: shape.reduce((s, p) => s + p.y, 0) / shape.length };
    return pointInPolygon(c, shape) ? c : null;
}

function reachable(grid: NavGrid, from: Vec2, to: Vec2): boolean {
    if (!grid.isWalkable(from)) return false;
    const path = grid.findPath(from, to);
    const end = path[path.length - 1] ?? from;
    return Math.hypot(end.x - to.x, end.y - to.y) <= grid.cellSize;
}
