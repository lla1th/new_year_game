import type { Vec2 } from '../nav/geometry';

export interface AmbientNpc { name: string; x: number; y: number; ambient?: string }

/**
 * Реплика мимоходом: ближайший в радиусе житель с `ambient`, который ещё не говорил в этот визит.
 * Ключ — случайный из `keysOf(prefix)` (`rnd` → [0,1)).
 */
export function pickAmbient (
    npcs: AmbientNpc[], ksyusha: Vec2, said: Set<string>, keysOf: (prefix: string) => string[],
    radius = 300, rnd: () => number = Math.random,
): { name: string; key: string } | null
{
    const near = npcs
        .filter(n => n.ambient && !said.has(n.name))
        .map(n => ({ n, d: Math.hypot(n.x - ksyusha.x, n.y - ksyusha.y) }))
        .filter(c => c.d <= radius && keysOf(c.n.ambient as string).length > 0)
        .sort((a, b) => a.d - b.d);
    if (!near.length) return null;
    const keys = keysOf(near[0].n.ambient as string);
    return { name: near[0].n.name, key: keys[Math.floor(rnd() * keys.length) % keys.length] };
}
