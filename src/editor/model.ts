import type { Edit } from '../../tools/editor/applyEdits';
import type { BoxOrShape, Condition, Pt, ScreenDef, SceneObjectDef } from '../game/scene/types';

/** Логика редактора без Phaser: хэндлы, перетаскивание → правки пути, выбор «состояние или база». Только dev. */

export type Has = (flag: string) => boolean;

export interface Handle {
    id: string;
    /** Объект, которому принадлежит хэндл (для выбора и инспектора). */
    object?: string;
    kind: 'at' | 'click' | 'approach' | 'blocker' | 'walkable' | 'blockers' | 'point' | 'arrival';
    x: number; y: number;
}

const r = Math.round;
const MIN_SIZE = 4;

export function cloneDef (def: ScreenDef): ScreenDef
{
    const walk = (v: unknown): unknown => {
        if (Array.isArray(v)) return v.map(walk);
        if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
        return v;   // числа, строки, булевы и функции
    };
    return walk(def) as ScreenDef;
}

/** Записывает значение по пути (последнее поле создаётся, если его нет). */
export function setPath (root: unknown, path: (string | number)[], value: unknown): void
{
    let node = root as Record<string | number, unknown>;
    for (let i = 0; i < path.length - 1; i++) {
        const next = node[path[i]];
        if (next === undefined || next === null) throw new Error(`нет пути ${path.slice(0, i + 1).join('.')}`);
        node = next as Record<string | number, unknown>;
    }
    node[path[path.length - 1]] = value;
}

function active (c: Condition, has: Has): boolean
{
    if (typeof c === 'string') return has(c);
    if (typeof c === 'function') return false;   // в предпросмотре функции не вычисляем
    if ('not' in c) return !has(c.not);
    return false;
}

type StateField = 'at' | 'scale' | 'flip';

/** Путь поля объекта: в первое подходящее состояние, которое само задаёт поле, иначе в базу. */
export function fieldPath (def: ScreenDef, name: string, field: StateField, has: Has): (string | number)[]
{
    const states = def.objects[name]?.states ?? [];
    for (let i = 0; i < states.length; i++) {
        if (states[i][field] !== undefined && active(states[i].when, has)) return ['objects', name, 'states', i, field];
    }
    return ['objects', name, field];
}

function effective<T> (o: SceneObjectDef, field: StateField, has: Has): T | undefined
{
    for (const st of o.states ?? []) if (st[field] !== undefined && active(st.when, has)) return st[field] as T;
    return o[field] as T | undefined;
}

/** Коробка (размер+смещение) или многоугольник относительно `at`. */
function boxCorners (at: Pt, b: BoxOrShape): { left: number; top: number; right: number; bottom: number } | null
{
    if (!b.size) return null;
    const [w, h] = b.size, [dx, dy] = b.offset ?? [0, 0];
    return { left: at[0] + dx - w / 2, top: at[1] + dy - h, right: at[0] + dx + w / 2, bottom: at[1] + dy };
}

export function listHandles (def: ScreenDef, has: Has): Handle[]
{
    const out: Handle[] = [];
    def.walkable.forEach((poly, j) => poly.forEach(([x, y], i) => out.push({ id: `walk:${j}:${i}`, kind: 'walkable', x, y })));
    (def.blockers ?? []).forEach((poly, j) => poly.forEach(([x, y], i) => out.push({ id: `blk:${j}:${i}`, kind: 'blockers', x, y })));
    for (const [n, p] of Object.entries(def.points)) out.push({ id: `pt:${n}`, kind: 'point', x: p[0], y: p[1] });
    for (const [from, a] of Object.entries(def.arrivals ?? {})) {
        out.push({ id: `arr:${from}:ksyusha`, kind: 'arrival', x: a.ksyusha[0], y: a.ksyusha[1] });
        out.push({ id: `arr:${from}:spitz`, kind: 'arrival', x: a.spitz[0], y: a.spitz[1] });
    }
    for (const [name, o] of Object.entries(def.objects)) {
        const at = effective<Pt>(o, 'at', has) ?? o.at;
        out.push({ id: `obj:${name}:at`, object: name, kind: 'at', x: at[0], y: at[1] });
        const shapeHandles = (kind: 'click' | 'blocker', b: BoxOrShape | undefined) => {
            if (!b) return;
            const c = boxCorners(o.at, b);
            if (c) {
                out.push({ id: `obj:${name}:${kind}:tl`, object: name, kind, x: c.left, y: c.top });
                out.push({ id: `obj:${name}:${kind}:br`, object: name, kind, x: c.right, y: c.bottom });
            } else if (b.shape) {
                b.shape.forEach(([x, y], i) => out.push({
                    id: `obj:${name}:${kind}:v:${i}`, object: name, kind,
                    x: b.absolute ? x : o.at[0] + x, y: b.absolute ? y : o.at[1] + y,
                }));
            }
        };
        shapeHandles('click', o.click);
        shapeHandles('blocker', o.blocker);
        if (o.approach) out.push({ id: `obj:${name}:approach`, object: name, kind: 'approach', x: o.at[0] + o.approach.at[0], y: o.at[1] + o.approach.at[1] });
    }
    return out;
}

function polyEdit (poly: number[][] | Pt[], i: number, x: number, y: number): number[][]
{
    return poly.map((p, k) => (k === i ? [r(x), r(y)] : [...p]));
}

/** Правки, которые получаются, если перетащить хэндл в мировую точку (x, y). Сам def не меняет. */
export function dragHandle (def: ScreenDef, h: Handle, x: number, y: number, has: Has): Edit[]
{
    const parts = h.id.split(':');
    switch (parts[0]) {
        case 'walk': return [{ path: ['walkable', Number(parts[1])], value: polyEdit(def.walkable[Number(parts[1])], Number(parts[2]), x, y) }];
        case 'blk': return [{ path: ['blockers', Number(parts[1])], value: polyEdit(def.blockers![Number(parts[1])], Number(parts[2]), x, y) }];
        case 'pt': return [{ path: ['points', parts[1]], value: [r(x), r(y)] }];
        case 'arr': return [{ path: ['arrivals', parts[1], parts[2]], value: [r(x), r(y)] }];
        default: break;
    }
    const name = parts[1];
    const o = def.objects[name];
    const part = parts[2];
    if (part === 'at') return [{ path: fieldPath(def, name, 'at', has), value: [r(x), r(y)] }];
    if (part === 'approach') return [{ path: ['objects', name, 'approach', 'at'], value: [r(x - o.at[0]), r(y - o.at[1])] }];
    const field = part as 'click' | 'blocker';
    const b = o[field]!;
    const c = boxCorners(o.at, b);
    if (c) {
        const corner = parts[3];
        let { left, top, right, bottom } = c;
        if (corner === 'tl') { left = Math.min(x, right - MIN_SIZE); top = Math.min(y, bottom - MIN_SIZE); }
        else { right = Math.max(x, left + MIN_SIZE); bottom = Math.max(y, top + MIN_SIZE); }
        return [
            { path: ['objects', name, field, 'size'], value: [r(right - left), r(bottom - top)] },
            { path: ['objects', name, field, 'offset'], value: [r((left + right) / 2 - o.at[0]), r(bottom - o.at[1])] },
        ];
    }
    const i = Number(parts[4]);
    const rel = b.absolute ? [r(x), r(y)] : [r(x - o.at[0]), r(y - o.at[1])];
    return [{ path: ['objects', name, field, 'shape'], value: b.shape!.map((p, k) => (k === i ? rel : [...p])) }];
}

/** Правка масштаба колесом: из эффективного значения, до двух знаков. */
export function scaleEdit (def: ScreenDef, name: string, factor: number, has: Has): Edit
{
    const o = def.objects[name];
    const cur = effective<number>(o, 'scale', has) ?? 1;
    return { path: fieldPath(def, name, 'scale', has), value: Math.round(cur * factor * 100) / 100 };
}
