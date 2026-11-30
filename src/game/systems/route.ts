import type { Vec2 } from '../nav/geometry';

export interface RouteState { pos: Vec2; index: number; pausedFor: number; moving: boolean; dx: number }

/** Шаг ходячего жителя: идёт к `points[index]`, по приходу стоит `pauseMs`, затем к следующей (по кругу). */
export function routeStep (
    pos: Vec2, points: Vec2[], index: number, speedPx: number, dtMs: number, pauseMs: number, pausedFor: number,
): RouteState
{
    const target = points[index];
    const dist = Math.hypot(target.x - pos.x, target.y - pos.y);
    if (dist > 1e-6) {
        const step = Math.min(dist, speedPx * dtMs / 1000);
        const dx = Math.sign(target.x - pos.x);
        const next = { x: pos.x + (target.x - pos.x) * step / dist, y: pos.y + (target.y - pos.y) * step / dist };
        if (step >= dist) next.x = target.x, next.y = target.y;
        return { pos: next, index, pausedFor: 0, moving: step < dist, dx };
    }
    const waited = pausedFor + dtMs;
    if (waited >= pauseMs) {
        const ni = (index + 1) % points.length;
        return { pos: { ...pos }, index: ni, pausedFor: 0, moving: false, dx: Math.sign(points[ni].x - pos.x) };
    }
    return { pos: { ...pos }, index, pausedFor: waited, moving: false, dx: 0 };
}
