import { describe, expect, it } from 'vitest';
import { GALLERY_COURSE_IDS, GalleryRun, galleryPosition, galleryTargetAt, galleryWave, TARGET_RADIUS, type GalleryTarget } from '../../src/puzzles/logic/gallery';

describe('новогодний тир', () => {
    it('сбрасывает серию и отделяет промах от штрафа за шпица', () => {
        const run = new GalleryRun('lanterns');
        expect(run.shoot('flake', 0)).toBe(100);
        expect(run.shoot('star', 200)).toBe(260);
        expect(run.shoot(undefined, 400)).toBe(0);
        expect(run.streak).toBe(0);
        expect(run.shoot('bell', 600)).toBe(150);
        expect(run.shoot('spitz', 800)).toBe(-250);
        expect(run.score).toBe(260);
        expect(run.bestStreak).toBe(2);
        expect(run.penalties).toBe(1);
        expect(run.accuracy).toBe(3 / 5);
    });

    it('расходует заряд только за принятый выстрел и завершает перезарядку по таймеру', () => {
        const run = new GalleryRun('blizzard');
        for (let i = 0; i < 5; i++) run.shoot('bell', i * 200);
        expect(run.ammo).toBe(0);
        expect(run.shoot('star', 1000)).toBeUndefined();
        expect(run.shoot('star', 1800)).toBeUndefined();
        expect(run.fired).toBe(5);
        run.tick(1900);
        expect(run.ammo).toBe(5);
        expect(run.shoot('flake', 1900)).toBe(200);
        expect(run.shoot('star', 1901)).toBeUndefined();
    });

    it.each(GALLERY_COURSE_IDS)('разные волны курса %s проходимы на S с запасом времени для выстрела', id => {
        let seed = 881;
        const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        const firstWaves = new Set<string>();
        for (let attempt = 0; attempt < 30; attempt++) {
            const run = new GalleryRun(id);
            for (let wave = 0; wave < 4; wave++) {
                const { targets } = galleryWave(id, wave, rng);
                if (wave === 0) firstWaves.add(JSON.stringify(targets));
                const remaining = new Set(targets);
                for (const target of targets) {
                    if (target.kind === 'spitz') continue;
                    const at = target.start + 750;
                    expect(at).toBeLessThan(target.start + target.duration - 400);
                    run.tick(at);
                    const { x, y } = galleryPosition(target, at);
                    expect(galleryTargetAt(remaining, at, x, y)).toBe(target);
                    expect(run.shoot(target.kind, at)).toBeGreaterThan(0);
                    remaining.delete(target);
                    if (!run.ammo) run.reload(at + 250);
                    for (const elapsed of [target.start, target.start + target.duration / 2, target.start + target.duration]) {
                        const { x, y } = galleryPosition(target, elapsed);
                        const r = TARGET_RADIUS[target.kind];
                        expect(x - r).toBeGreaterThanOrEqual(0);
                        expect(x + r).toBeLessThanOrEqual(1100);
                        expect(y - r).toBeGreaterThanOrEqual(0);
                        expect(y + r).toBeLessThanOrEqual(342);
                    }
                }
                if (wave === 2) expect(run.bonusReady).toBe(true);
                if (wave < 3) run.nextWave();
            }
            expect(run.rank()).toBe('S');
        }
        expect(firstWaves.size).toBeGreaterThan(1);
    });

    it('для бонуса нужны звёзды и чистая серия волн', () => {
        const run = new GalleryRun('lanterns');
        run.hits = run.requiredHits;
        expect(run.bonusReady).toBe(false);
        run.stars = 2;
        expect(run.bonusReady).toBe(true);
        run.penalties = 1;
        expect(run.bonusReady).toBe(false);
    });

    it('при касании принимает промах мимо контура и отдаёт приоритет видимой мишени перед допуском', () => {
        const star: GalleryTarget = { kind: 'star', lane: 1, fromRight: false, start: 0, duration: 2000, motion: 'sweep' };
        const decoy: GalleryTarget = { ...star, kind: 'spitz', start: 108 };
        const at = 1000;
        const radius = 64;
        const { x, y } = galleryPosition(star, at, radius);
        expect(galleryTargetAt([star], at, x, y + 56)).toBeUndefined();
        expect(galleryTargetAt([star], at, x, y + 56, radius)).toBe(star);
        expect(galleryTargetAt([star, decoy], at, x, y, radius)).toBe(star);
        expect(galleryTargetAt([star, decoy], at, x - 49, y, radius)).toBe(decoy);
        expect(galleryTargetAt([decoy], at, x - 49, y + 56, radius)).toBeUndefined();
    });

    it.each(GALLERY_COURSE_IDS)('на таче курс %s оставляет секунду на кнопку перезарядки до следующей мишени', id => {
        let seed = 41;
        const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        for (let attempt = 0; attempt < 30; attempt++) {
            const run = new GalleryRun(id);
            for (let wave = 0; wave < 4; wave++) {
                const { targets } = galleryWave(id, wave, rng, true);
                const remaining = new Set(targets);
                for (const target of targets) {
                    if (target.kind === 'spitz') continue;
                    expect(run.reloadUntil).toBeLessThan(target.start);
                    const at = target.start + 900;
                    run.tick(at);
                    const { x, y } = galleryPosition(target, at, 64);
                    expect(galleryTargetAt(remaining, at, x, y, 64)).toBe(target);
                    expect(run.shoot(target.kind, at)).toBeGreaterThan(0);
                    remaining.delete(target);
                    if (!run.ammo) run.reload(at + 1000);
                }
                if (wave === 2) expect(run.bonusReady).toBe(true);
                if (wave < 3) run.nextWave();
            }
            expect(run.rank()).toBe('S');
        }
    });
});
