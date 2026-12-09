import type { FlagId } from '../data/types';
import type { Vec2, Polygon } from '../nav/geometry';
import type { GameStateModel } from '../../state/GameStateModel';
import { evalCondition } from './game';
import { defaultMode } from './highlightDefaults';
import type { HighlightMode, HighlightSpec } from './types';

export type Trigger = 'hover' | 'hint' | 'tap';
export type ResolvedMode = HighlightMode | 'exit';

/** Всё, что нужно подсветке об объекте экрана (кликабельном или нет). */
export interface ResolvedObject {
    name: string;
    at: Vec2;
    /** Имена спрайтов объекта (база и варианты состояний). */ spriteNames: string[];
    /** Спрайты других объектов, подсвечиваемых вместе (`highlight.with`). */ withNames: string[];
    hasExit: boolean;
    /** Многоугольник зоны клика (нет у объектов без клика). */ clickShape?: Polygon;
    highlight?: HighlightSpec;
}

/** Режим подсветки объекта для триггера: `when` → явное поле триггера → общий `mode` → умолчание. */
export function resolveHighlight(o: ResolvedObject, trigger: Trigger, state: GameStateModel): ResolvedMode {
    const h = o.highlight;
    if (h?.when !== undefined && !evalCondition(h.when, state)) return 'none';
    const explicit = h?.[trigger] ?? h?.mode;
    if (explicit !== undefined) return explicit;
    return defaultMode({ hasSprite: o.spriteNames.length > 0, hasExit: o.hasExit });
}

/** Постоянные подсветки из действий (`g.highlight`): не сохраняются, живут до `unhighlight` или флага `until`. */
export class ActiveHighlights {
    private items = new Map<string, { mode: HighlightMode; until?: FlagId }>();
    add(name: string, mode: HighlightMode, until?: FlagId): void { this.items.set(name, { mode, until }); }
    remove(name: string): void { this.items.delete(name); }
    clear(): void { this.items.clear(); }
    active(has: (f: FlagId) => boolean): [string, HighlightMode][] {
        for (const [n, v] of this.items) if (v.until && has(v.until)) this.items.delete(n);
        return [...this.items].map(([n, v]) => [n, v.mode]);
    }
}
