/** P-GEARS «Привод шкафчика»: расставить запасные шестерёнки так, чтобы замок крутился по часовой (спека §4.2). */

export type GearSize = 1 | 2 | 3;                       // радиус в условных единицах
export interface Peg { id: string; x: number; y: number }
export interface GearsLevel {
    pegs: Peg[]; driver: { peg: string; size: GearSize }; lock: { peg: string; size: GearSize };
    blocked: string[];               // гнездо украденной шестерни — ставить нельзя
    spares: GearSize[];              // [1, 1, 2, 3]
    unlockDir: 1 | -1;               // 1 = по часовой
}
export type Placement = Readonly<Record<string, GearSize>>;   // pegId → размер
export type Spin = { kind: 'ok'; dir: Map<string, 1 | -1> } | { kind: 'jam' };

const EPS = 0.05;

function pegOf(level: GearsLevel, id: string): Peg {
    const p = level.pegs.find(q => q.id === id);
    if (!p) throw new Error(`gears: unknown peg "${id}"`);
    return p;
}

const dist = (a: Peg, b: Peg): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Все шестерёнки на поле: ведущая, замок и поставленные игроком (pegId → размер). */
function allGears(level: GearsLevel, p: Placement): [string, GearSize][] {
    return [[level.driver.peg, level.driver.size], [level.lock.peg, level.lock.size], ...Object.entries(p)];
}

export const meshes = (a: Peg, ra: number, b: Peg, rb: number): boolean => Math.abs(dist(a, b) - (ra + rb)) < EPS;
export const overlaps = (a: Peg, ra: number, b: Peg, rb: number): boolean => dist(a, b) < ra + rb - EPS;

export function canPlace(level: GearsLevel, p: Placement, peg: string, size: GearSize): boolean {
    if (level.blocked.includes(peg) || peg === level.driver.peg || peg === level.lock.peg || peg in p) return false;
    const have = level.spares.filter(s => s === size).length;
    const used = Object.values(p).filter(s => s === size).length;
    if (used >= have) return false;
    const me = pegOf(level, peg);
    return allGears(level, p).every(([id, s]) => !overlaps(me, size, pegOf(level, id), s));
}

/** Обход от ведущей шестерни (dir = 1): соседние крутятся в разные стороны; противоречие (нечётный цикл) → jam. */
export function spin(level: GearsLevel, p: Placement): Spin {
    const gears = allGears(level, p);
    const dir = new Map<string, 1 | -1>([[level.driver.peg, 1]]);
    const queue = [level.driver.peg];
    while (queue.length) {
        const cur = queue.shift() as string;
        const curSize = gears.find(g => g[0] === cur)![1];
        for (const [id, s] of gears) {
            if (id === cur || !meshes(pegOf(level, cur), curSize, pegOf(level, id), s)) continue;
            const want = (dir.get(cur) === 1 ? -1 : 1) as 1 | -1;
            const have = dir.get(id);
            if (have === undefined) { dir.set(id, want); queue.push(id); } else if (have !== want) return { kind: 'jam' };
        }
    }
    return { kind: 'ok', dir };
}

export function lockState(level: GearsLevel, p: Placement): 'still' | 'wrong' | 'open' | 'jam' {
    const r = spin(level, p);
    if (r.kind === 'jam') return 'jam';
    const d = r.dir.get(level.lock.peg);
    if (d === undefined) return 'still';
    return d === level.unlockDir ? 'open' : 'wrong';
}

/** Все расстановки, при которых замок открывается (перебор по штырькам и размерам). */
export function solutions(level: GearsLevel): Placement[] {
    const free = level.pegs.map(q => q.id).filter(id => !level.blocked.includes(id) && id !== level.driver.peg && id !== level.lock.peg);
    const sizes = [...new Set(level.spares)].sort() as GearSize[];
    const out: Placement[] = [];
    const walk = (i: number, p: Record<string, GearSize>): void => {
        if (i === free.length) {
            if (Object.keys(p).length && lockState(level, p) === 'open') out.push({ ...p });
            return;
        }
        walk(i + 1, p);
        for (const s of sizes) {
            if (!canPlace(level, p, free[i], s)) continue;
            p[free[i]] = s;
            walk(i + 1, p);
            delete p[free[i]];
        }
    };
    walk(0, {});
    return out;
}

// The short route reverses the lock. Only the longer route below engages it clockwise.
export const GEARS_LEVEL: GearsLevel = {
    pegs: [
        { id: 'D', x: -6, y: 0 }, { id: 'L', x: 6, y: 0 },
        { id: 'blocked', x: 0, y: -1.3 },
        { id: 'shortLeft', x: -3, y: 0 }, { id: 'shortRight', x: 1, y: 0 },
        { id: 'lowerLeft', x: -5.479, y: 2.954 }, { id: 'lowerMiddle', x: -1.479, y: 2.954 },
        { id: 'lowerRight', x: 3.518, y: 3.137 },
    ],
    driver: { peg: 'D', size: 2 }, lock: { peg: 'L', size: 2 },
    blocked: ['blocked'], spares: [1, 1, 2, 3], unlockDir: 1,
};

export const RING_STEPS = 6;
export type Ring = 0 | 1 | 2;
export type RingOffsets = readonly [number, number, number];
export const INITIAL_RINGS: RingOffsets = [4, 0, 4];

/** The inner ring drives the whole assembly. Other rings carry their inner neighbour. */
export function turnRing(offsets: RingOffsets, ring: Ring): RingOffsets {
    const advance = (index: Ring) => ring === 2 || index === ring || index === ring + 1 ? (offsets[index] + 1) % RING_STEPS : offsets[index];
    return [advance(0), advance(1), advance(2)];
}

export function boltReleased(offsets: RingOffsets): boolean {
    return offsets.every(offset => offset === 0);
}
