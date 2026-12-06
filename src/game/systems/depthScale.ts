import { pointInPolygon, type Polygon, type Vec2 } from '../nav/geometry';

/** Масштаб Ксюши и шпица по линии подошв: `stops` — пары «Y подошв → масштаб», между ними линейно. */
export interface DepthScale { stops: { y: number; scale: number }[]; zone?: Polygon }

/** Масштаб в точке `p`; вне `zone` (если она задана) и без таблицы — 1. */
export function depthScaleAt (d: DepthScale | undefined, p: Vec2): number
{
    if (!d || d.stops.length === 0) return 1;
    if (d.zone && !pointInPolygon(p, d.zone)) return 1;
    const s = d.stops;
    if (p.y <= s[0].y) return s[0].scale;
    for (let i = 1; i < s.length; i++) {
        if (p.y <= s[i].y) {
            const t = (p.y - s[i - 1].y) / (s[i].y - s[i - 1].y);
            return s[i - 1].scale + (s[i].scale - s[i - 1].scale) * t;
        }
    }
    return s[s.length - 1].scale;
}

/** Таблица из свойства карты: JSON `{"stops":[[y,scale],...],"zone":[[x,y],...]}`. */
export function parseDepthScale (raw: unknown): DepthScale | undefined
{
    if (typeof raw !== 'string' || !raw) return undefined;
    const j = JSON.parse(raw) as { stops: [number, number][]; zone?: [number, number][] };
    const stops = j.stops.map(([y, scale]) => ({ y, scale })).sort((a, b) => a.y - b.y);
    return { stops, ...(j.zone ? { zone: j.zone.map(([x, y]) => ({ x, y })) } : {}) };
}
