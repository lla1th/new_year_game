const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * Новая прокрутка камеры по X: цель держится в центральной зоне шириной `deadZone`,
 * результат всегда в `[0, mapW - viewW]`.
 */
export function followScrollX (targetX: number, scrollX: number, mapW: number, viewW = 1920, deadZone = 480): number
{
    const max = Math.max(0, mapW - viewW);
    const left = scrollX + (viewW - deadZone) / 2;
    const right = left + deadZone;
    let next = scrollX;
    if (targetX > right) next = targetX - (viewW + deadZone) / 2;
    else if (targetX < left) next = targetX - (viewW - deadZone) / 2;
    return clamp(next, 0, max);
}

/** Прокрутка, при которой центр экрана — на хотспоте (с тем же ограничением по границам). */
export function zoomScrollX (hotspotCenterX: number, mapW: number, viewW = 1920): number
{
    return clamp(hotspotCenterX - viewW / 2, 0, Math.max(0, mapW - viewW));
}
