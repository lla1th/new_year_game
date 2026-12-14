import type { FlagId } from '../data/types';
import type { HotspotDef } from '../map/parseTiledMap';
import { pointInPolygon, type Vec2 } from '../nav/geometry';

const EXIT_CLICK_PADDING = 48;

export function exitSide(hotspot: HotspotDef, playerX: number): 'left' | 'right' {
    const dx = hotspot.approach.x - playerX;
    if (Math.abs(dx) < 1) return hotspot.facing.endsWith('l') ? 'left' : 'right';
    return dx < 0 ? 'left' : 'right';
}

/** True if the hotspot is shown and clickable for the current flags. */
export function isHotspotActive(h: HotspotDef, hasFlag: (f: FlagId) => boolean): boolean {
    if (h.hiddenIf && hasFlag(h.hiddenIf)) return false;
    if (h.enabledIf && !hasFlag(h.enabledIf)) return false;
    return true;
}

/** Area of a hotspot polygon (shoelace). */
function area(h: HotspotDef): number {
    let a = 0;
    for (let i = 0, n = h.shape.length; i < n; i++) {
        const p = h.shape[i], q = h.shape[(i + 1) % n];
        a += p.x * q.y - q.x * p.y;
    }
    return Math.abs(a) / 2;
}

/**
 * Hotspot under point `p`; on overlap the last one in the list wins, with one exception: a townsperson
 * (`cursor: 'talk'`) beats a bigger prop or exit drawn over it — a walking baker in front of the ovens must still
 * take the key. A small clue lying on a character (a stain on Bryuzgin) stays on top. Honours enabledIf / hiddenIf.
 */
export function hitTestHotspots(
    list: HotspotDef[], p: Vec2, hasFlag: (f: FlagId) => boolean,
    isInFront?: (candidate: HotspotDef, current: HotspotDef) => boolean,
): HotspotDef | null {
    let best: HotspotDef | null = null;
    for (let i = list.length - 1; i >= 0; i--) {
        const h = list[i];
        if (!isHotspotActive(h, hasFlag) || !pointInPolygon(p, h.shape)) continue;
        if (!best) best = h;
        else if (h.cursor === 'talk' && best.cursor !== 'talk' && area(best) > area(h)) best = h;
        else if (h.cursor === 'talk' && best.cursor === 'talk' && isInFront?.(h, best)) best = h;
    }
    return best;
}

/** Небольшой запас вокруг выхода, когда игрок не попал ни в одну область клика. */
export function hitTestNearbyExits(list: HotspotDef[], p: Vec2, canExit: (h: HotspotDef) => boolean): HotspotDef | null {
    let best: HotspotDef | null = null;
    let bestDistance = EXIT_CLICK_PADDING;
    for (let i = list.length - 1; i >= 0; i--) {
        const hotspot = list[i];
        if (!canExit(hotspot)) continue;
        const { shape } = hotspot;
        let a = shape.at(-1)!;
        for (const b of shape) {
            const dx = b.x - a.x, dy = b.y - a.y;
            const lengthSquared = dx * dx + dy * dy;
            const fraction = lengthSquared ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared : 0;
            const t = Math.max(0, Math.min(1, fraction));
            const distance = Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
            if (distance < bestDistance) {
                best = hotspot;
                bestDistance = distance;
            }
            a = b;
        }
    }
    return best;
}
