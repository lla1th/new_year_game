import { describe, expect, it } from 'vitest';
import { INSTRUMENTS, VOICES, blipFreq, shouldBlip } from '../../src/game/audio/talkBlips';

describe('голоса персонажей', () => {
    it('у каждого говорящего свой голос, двух одинаковых нет', () => {
        const sig = Object.values(VOICES).map(v => `${v.instrument}|${v.freq}`);
        expect(new Set(sig).size).toBe(sig.length);
    });

    it('голоса звучат инструментами игры', () => {
        for (const v of Object.values(VOICES)) expect(INSTRUMENTS[v.instrument]).toBeDefined();
    });

    it('на пробелах и знаках препинания не пищит', () => {
        expect(shouldBlip({ ...VOICES.ksyusha, every: 1 }, ' , !', 0, 4)).toBeNull();
        expect(shouldBlip({ ...VOICES.ksyusha, every: 1 }, ' а', 0, 2)).toBe('а');
    });

    it('пищит раз в every символов', () => {
        const v = { ...VOICES.snail, every: 3 };
        expect(shouldBlip(v, 'абвгде', 1, 3)).toBeNull();
        expect(shouldBlip(v, 'абвгде', 2, 4)).toBe('г');
    });

    it('высота — в пределах разброса и одинакова для одной буквы', () => {
        for (const v of Object.values(VOICES)) {
            const f = blipFreq(v, 'ж');
            expect(f).toBeGreaterThanOrEqual(v.freq);
            expect(f).toBeLessThanOrEqual(v.freq * Math.pow(2, v.spread / 12) + 1e-6);
            expect(blipFreq(v, 'Ж')).toBe(f);
        }
    });
});
