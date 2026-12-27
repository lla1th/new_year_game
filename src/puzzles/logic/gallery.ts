export const GALLERY_COURSE_IDS = ['lanterns', 'sleigh', 'blizzard'] as const;
export type GalleryCourseId = typeof GALLERY_COURSE_IDS[number];
export type GalleryRank = 'C' | 'B' | 'A' | 'S';
export type GalleryTargetKind = 'flake' | 'bell' | 'star' | 'spitz';
type Motion = 'sweep' | 'rise' | 'zigzag';

export interface GalleryTarget {
    kind: GalleryTargetKind;
    lane: number;
    fromRight: boolean;
    start: number;
    duration: number;
    motion: Motion;
}

const F = 'flake', B = 'bell', S = 'star', X = 'spitz';
export const GALLERY_COURSES = {
    lanterns: { pace: 1280, life: 2350, capacity: 6, reload: 1000, record: 1750, motions: ['sweep'],
        waves: [[F, F, B, F, S], [B, X, F, B, S], [F, B, X, F, S, B]] },
    sleigh: { pace: 1060, life: 2100, capacity: 5, reload: 1050, record: 2300, motions: ['rise', 'sweep'],
        waves: [[F, B, S, X, B, F], [B, F, X, B, S, B], [S, B, F, X, S, B, B]] },
    blizzard: { pace: 850, life: 1840, capacity: 5, reload: 900, record: 2850, motions: ['zigzag', 'rise', 'sweep'],
        waves: [[B, F, S, X, B, F, B], [S, B, X, F, S, X, B], [B, S, F, X, B, S, X, B]] },
} as const satisfies Record<GalleryCourseId, {
    pace: number; life: number; capacity: number; reload: number; record: number; motions: readonly Motion[];
    waves: readonly (readonly GalleryTargetKind[])[];
}>;

export const GALLERY_POINTS = { flake: 100, bell: 150, star: 240, spitz: -250 } as const;
export const TARGET_RADIUS = { flake: 46, bell: 42, star: 32, spitz: 44 };
export const GALLERY_WIDTH = 1100, GALLERY_HEIGHT = 342;
const TOUCH_ART_PADDING = 8;
const BONUS: readonly GalleryTargetKind[] = [S, B, S, B, S, B, S, S];
const BONUS_MOTIONS: readonly Motion[] = ['zigzag', 'rise', 'sweep'];

export interface GalleryWave {
    targets: GalleryTarget[];
    endsAt: number;
}

export function galleryWave(id: GalleryCourseId, index: number, rng = Math.random, touch = false): GalleryWave {
    const { waves, pace, life, motions, capacity, reload } = GALLERY_COURSES[id];
    const bonus = index >= waves.length;
    const kinds = [...(waves[index] ?? BONUS)];
    for (let i = kinds.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    if (kinds[0] === X) {
        const firstPrize = kinds.findIndex(kind => kind !== X);
        [kinds[0], kinds[firstPrize]] = [kinds[firstPrize], kinds[0]];
    }
    const paths = bonus ? BONUS_MOTIONS : motions;
    const touchDelay = bonus || id === 'blizzard' ? 260 : 170;
    const targetInterval = (bonus ? 660 : pace) + (touch ? touchDelay : 0);
    const targetLife = (bonus ? 1770 : life) + (touch ? 500 : 0);
    const firstLane = Math.floor(rng() * 3);
    const laneStep = rng() < 0.5 ? 1 : 2;
    let start = 850;
    let used = 0;
    const targets = kinds.map((kind, i): GalleryTarget => {
        const target: GalleryTarget = {
            kind,
            lane: (firstLane + i * laneStep) % 3,
            fromRight: rng() < 0.5,
            start,
            duration: targetLife - (kind === S ? 150 : 0),
            motion: paths[Math.floor(rng() * paths.length)],
        };
        start += targetInterval + Math.floor(rng() * 100);
        // After a full clip, leave enough room for a reaction and a manual reload.
        if (kind !== X && ++used % capacity === 0) start += reload + (touch ? 1350 : 300);
        return target;
    });
    return { targets, endsAt: Math.max(...targets.map(t => t.start + t.duration)) + 300 };
}

/** Coordinates are local to the stage. Movement and hit detection use the same path. */
export function galleryPosition(target: GalleryTarget, elapsed: number, touchRadius = 0) {
    const progress = (elapsed - target.start) / target.duration;
    const direction = target.fromRight ? -1 : 1;
    const laneY = 66 + target.lane * 105;
    const x = target.motion === 'rise' ? (progress - 0.5) * 780 : (progress - 0.5) * 960;
    const y = target.motion === 'rise' ? Math.sin(progress * Math.PI) * -27
        : target.motion === 'zigzag' ? Math.sin(progress * Math.PI * 3) * 26 : 0;
    const offset = y * (target.lane === 0 && target.motion === 'rise' ? -1 : 1);
    const margin = Math.max(touchRadius, gallerySignRadius(target.kind, touchRadius > 0) + 3);
    return {
        x: Math.max(margin, Math.min(GALLERY_WIDTH - margin, GALLERY_WIDTH / 2 + x * direction)),
        y: Math.max(margin, Math.min(GALLERY_HEIGHT - margin, laneY + offset)),
    };
}

export function gallerySignRadius(kind: GalleryTargetKind, touch: boolean): number {
    return TARGET_RADIUS[kind] + (touch ? TOUCH_ART_PADDING : 0);
}

export function galleryTargetActive(target: GalleryTarget, elapsed: number): boolean {
    return elapsed >= target.start && elapsed < target.start + target.duration;
}

export function galleryTargetAt(targets: Iterable<GalleryTarget>, elapsed: number, x: number, y: number, touchRadius = 0) {
    let best: GalleryTarget | undefined;
    let bestDistance = Infinity;
    let bestDirect = false;
    // For mouse input the last drawn target is frontmost. Touch gives visible signs
    // priority over the extra hit area and uses the nearest centre when areas overlap.
    for (const target of Array.from(targets).reverse()) {
        if (!galleryTargetActive(target, elapsed)) continue;
        const p = galleryPosition(target, elapsed, touchRadius);
        const distance = Math.hypot(p.x - x, p.y - y);
        const signRadius = gallerySignRadius(target.kind, touchRadius > 0);
        const direct = distance <= signRadius;
        if (!direct && (distance > touchRadius || target.kind === X)) continue;
        if (!touchRadius) return target;
        if (bestDirect && !direct) continue;
        if (direct === bestDirect && distance >= bestDistance) continue;
        best = target;
        bestDistance = distance;
        bestDirect = direct;
    }
    return best;
}

export class GalleryRun {
    readonly config: typeof GALLERY_COURSES[GalleryCourseId];
    readonly requiredHits: number;
    wave = 0;
    score = 0;
    streak = 0;
    bestStreak = 0;
    hits = 0;
    stars = 0;
    penalties = 0;
    fired = 0;
    ammo: number;
    reloadUntil = 0;
    nextShotAt = 0;

    constructor(id: GalleryCourseId) {
        this.config = GALLERY_COURSES[id];
        this.ammo = this.config.capacity;
        this.requiredHits = this.config.waves.flat().filter(kind => kind !== X).length;
    }

    get accuracy(): number { return this.fired ? this.hits / this.fired : 0; }
    get bonusReady(): boolean {
        return this.hits >= Math.ceil(this.requiredHits * 0.8) && this.stars >= 2 && this.penalties === 0;
    }

    nextWave(): void {
        this.wave++;
        this.ammo = this.config.capacity;
        this.nextShotAt = 0;
        this.reloadUntil = 0;
    }

    reload(at: number): void {
        if (!this.reloadUntil && this.ammo < this.config.capacity) this.reloadUntil = at + this.config.reload;
    }

    tick(at: number): void {
        if (this.reloadUntil && at >= this.reloadUntil) {
            this.reloadUntil = 0;
            this.ammo = this.config.capacity;
        }
    }

    shoot(kind: GalleryTargetKind | undefined, at: number): number | undefined {
        if (this.reloadUntil || at < this.nextShotAt) return undefined;
        if (this.ammo === 0) {
            this.reload(at);
            return undefined;
        }
        this.ammo--;
        this.fired++;
        this.nextShotAt = at + 145;
        let points = 0;
        if (kind && kind !== X) {
            this.hits++;
            if (kind === S) this.stars++;
            this.streak++;
            this.bestStreak = Math.max(this.bestStreak, this.streak);
            points = GALLERY_POINTS[kind] + Math.min((this.streak - 1) * 20, 100);
        } else {
            this.streak = 0;
            if (kind === X) {
                this.penalties++;
                points = GALLERY_POINTS[kind];
            }
        }
        this.score = Math.max(0, this.score + points);
        return points;
    }

    rank(): GalleryRank {
        if (this.wave === 3 && this.score >= this.config.record * 2 && this.accuracy >= 0.8 && this.penalties === 0) return 'S';
        if (this.score > this.config.record) return 'A';
        if (this.score >= this.config.record * 0.6) return 'B';
        return 'C';
    }
}
