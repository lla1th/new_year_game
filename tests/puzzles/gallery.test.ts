import { describe, expect, it } from 'vitest';
import { GALLERY_COURSE_IDS, GalleryRun, galleryPosition, galleryWave, TARGET_RADIUS } from '../../src/puzzles/logic/gallery';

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

    it.each(GALLERY_COURSE_IDS)('курс %s можно полностью пройти на S с доступными зарядами', id => {
        const run = new GalleryRun(id);
        for (let wave = 0; wave < 4; wave++) {
            for (const target of galleryWave(id, wave).targets) {
                if (target.kind === 'spitz') continue;
                let at = Math.max(target.start + 200, run.nextShotAt);
                if (!run.ammo) {
                    run.reload(run.nextShotAt);
                    at = Math.max(at, run.reloadUntil);
                }
                expect(at).toBeLessThan(target.start + target.duration);
                run.tick(at);
                expect(run.shoot(target.kind, at)).toBeGreaterThan(0);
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
});
