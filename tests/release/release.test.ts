import { describe, expect, it } from 'vitest';
import { parseReleaseAt, parseReleaseConfig, plural, releaseGate, timeLeft } from '../../src/release/release';

const at = new Date('2026-12-31T23:00:00+03:00');
const base = { releaseAt: at, dev: false, search: '', previewKey: undefined, storedPreview: null };

describe('таймер выхода', () => {
    it('разбирает дату с поясом и игнорирует пустое/мусор', () => {
        expect(parseReleaseAt('2026-12-31T23:00:00+03:00')?.toISOString()).toBe('2026-12-31T20:00:00.000Z');
        expect(parseReleaseAt('')).toBeNull();
        expect(parseReleaseAt(undefined)).toBeNull();
        expect(parseReleaseAt('завтра')).toBeNull();
        expect(parseReleaseAt(12345)).toBeNull();
    });

    it('читает release.json и поправку часов по заголовку Date', () => {
        const local = Date.parse('2026-12-20T10:00:00Z');
        const cfg = parseReleaseConfig('{"releaseAt":"2026-12-31T23:00:00+03:00","previewKey":" ksu "}', 'Sun, 20 Dec 2026 10:00:30 GMT', local);
        expect(cfg.releaseAt?.getTime()).toBe(at.getTime());
        expect(cfg.previewKey).toBe('ksu');
        expect(cfg.skew).toBe(30_000);
        expect(parseReleaseConfig('{}', null, local)).toEqual({ releaseAt: null, previewKey: undefined, skew: 0 });
        // dev-сервер без файла отдаёт index.html
        expect(parseReleaseConfig('<!doctype html>', null, local).releaseAt).toBeNull();
        expect(parseReleaseConfig('null', null, local).releaseAt).toBeNull();
    });

    it('считает дни, часы, минуты и секунды', () => {
        const now = at.getTime() - ((2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000);
        expect(timeLeft(at, now)).toMatchObject({ days: 2, hours: 3, minutes: 4, seconds: 5 });
        expect(timeLeft(at, at.getTime() + 5000).total).toBe(0);
    });

    it('склоняет слова', () => {
        expect([1, 2, 5, 11, 12, 21, 22, 25].map(n => plural(n, 'день', 'дня', 'дней')))
            .toEqual(['день', 'дня', 'дней', 'дней', 'дней', 'день', 'дня', 'дней']);
    });

    it('закрывает игру до срока и открывает после', () => {
        expect(releaseGate({ ...base, now: at.getTime() - 1000 }).locked).toBe(true);
        expect(releaseGate({ ...base, now: at.getTime() }).locked).toBe(false);
        expect(releaseGate({ ...base, releaseAt: null, now: 0 }).locked).toBe(false);
    });

    it('dev-сервер не закрывает, но ?countdown=1 показывает отсчёт', () => {
        expect(releaseGate({ ...base, dev: true, now: 0 }).locked).toBe(false);
        expect(releaseGate({ ...base, dev: true, releaseAt: null, now: 0, search: '?countdown=1' }).locked).toBe(true);
        expect(releaseGate({ ...base, dev: false, now: 0, search: '?countdown=1' }).locked).toBe(true);
    });

    it('ключ предпросмотра открывает игру до срока и запоминается', () => {
        const early = { ...base, now: 0, previewKey: 'ksu' };
        expect(releaseGate({ ...early, search: '?preview=ksu' })).toEqual({ locked: false, rememberPreview: 'ksu' });
        expect(releaseGate({ ...early, storedPreview: 'ksu' }).locked).toBe(false);
        expect(releaseGate({ ...early, search: '?preview=wrong' }).locked).toBe(true);
        expect(releaseGate({ ...base, now: 0, search: '?preview=' }).locked).toBe(true);
    });
});
