import type { FlagId } from '../data/types';
import type { HotspotDef } from '../map/parseTiledMap';
import { pointInPolygon, type Vec2 } from '../nav/geometry';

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
