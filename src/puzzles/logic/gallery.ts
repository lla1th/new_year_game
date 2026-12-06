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
    lanterns: { pace: 1250, life: 2200, capacity: 6, reload: 1000, record: 1750, motion: 'sweep',
        waves: [[F, F, B, F, S], [B, X, F, B, S], [F, B, X, F, S, B]] },
    sleigh: { pace: 1020, life: 1900, capacity: 5, reload: 1050, record: 2300, motion: 'rise',
        waves: [[F, B, S, X, B, F], [B, F, X, B, S, B], [S, B, F, X, S, B, B]] },
    blizzard: { pace: 790, life: 1580, capacity: 5, reload: 900, record: 2850, motion: 'zigzag',
        waves: [[B, F, S, X, B, F, B], [S, B, X, F, S, X, B], [B, S, F, X, B, S, X, B]] },
} as const satisfies Record<GalleryCourseId, {
    pace: number; life: number; capacity: number; reload: number; record: number; motion: Motion;
    waves: readonly (readonly GalleryTargetKind[])[];
}>;

const POINTS = { flake: 100, bell: 150, star: 240, spitz: -250 };
export const TARGET_RADIUS = { flake: 46, bell: 42, star: 32, spitz: 44 };
const LANES = [1, 0, 2, 1, 2, 0, 1, 2];
const BONUS: readonly GalleryTargetKind[] = [S, B, S, B, S, B, S, S];

export interface GalleryWave {
    targets: GalleryTarget[];
    endsAt: number;
}

export function galleryWave(id: GalleryCourseId, index: number): GalleryWave {
    const { waves, pace, life, motion } = GALLERY_COURSES[id];
    const kinds = waves[index] ?? BONUS;
    const targets = kinds.map((kind, i): GalleryTarget => ({
        kind,
        lane: LANES[(i + index * 2) % LANES.length],
        fromRight: (i + index) % 2 === 1,
        start: 850 + i * (index === 3 ? 490 : pace),
        duration: (index === 3 ? 1550 : life) - (kind === S ? 190 : 0),
        motion: index === 3 ? 'zigzag' : motion,
    }));
    return { targets, endsAt: Math.max(...targets.map(t => t.start + t.duration)) + 300 };
}

/** Coordinates are local to the stage. Movement and hit detection use the same path. */
export function galleryPosition(target: GalleryTarget, elapsed: number) {
    const progress = (elapsed - target.start) / target.duration;
    const direction = target.fromRight ? -1 : 1;
    const laneY = 80 + target.lane * 91;
    const x = target.motion === 'rise' ? (progress - 0.5) * 780 : (progress - 0.5) * 960;
    const y = target.motion === 'rise' ? Math.sin(progress * Math.PI) * -65
        : target.motion === 'zigzag' ? Math.sin(progress * Math.PI * 3) * 28 : 0;
    return { x: 550 + x * direction, y: laneY + y * (target.lane === 0 && target.motion === 'rise' ? -1 : 1) };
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
            points = POINTS[kind] + Math.min((this.streak - 1) * 20, 100);
        } else {
            this.streak = 0;
            if (kind === X) {
                this.penalties++;
                points = POINTS[kind];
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
