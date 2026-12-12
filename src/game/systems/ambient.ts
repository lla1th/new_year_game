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

export interface BubbleBox { x: number; y: number }

/**
 * Где встать облачку реплики (origin 0.5,1): над макушкой `headTop`, но целиком в кадре камеры
 * `view` (мировые координаты) с полем `margin`. Если над головой места нет — облачко опускается
 * до верхнего края кадра, а не уходит за него.
 */
export function placeBubble (
    anchorX: number, headTop: number, size: { width: number; height: number },
    view: { x: number; y: number; width: number; height: number }, gap = 12, margin = 16,
): BubbleBox
{
    const half = size.width / 2;
    const minX = view.x + margin + half;
    const maxX = view.x + view.width - margin - half;
    const x = minX > maxX ? view.x + view.width / 2 : Math.min(Math.max(anchorX, minX), maxX);
    const minY = view.y + margin + size.height;
    const maxY = view.y + view.height - margin;
    const y = Math.min(Math.max(headTop - gap, minY), maxY);
    return { x, y };
}
