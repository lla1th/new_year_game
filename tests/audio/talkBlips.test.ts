import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VOICES, VOICE_SAMPLES, voiceDetune } from '../../src/game/audio/talkBlips';

describe('голоса персонажей', () => {
    it('у каждого говорящего свой звук, двух одинаковых нет', () => {
        const sig = Object.values(VOICES).map(v => JSON.stringify(v));
        expect(new Set(sig).size).toBe(sig.length);
    });

    it('шпиц лает, кошка мяукает, ворона каркает — записями', () => {
        expect(VOICES.spitz).toMatchObject({ sample: 'voice_spitz' });
        expect(VOICES.vasilisa).toMatchObject({ sample: 'voice_cat' });
        expect(VOICES.crow).toMatchObject({ sample: 'voice_crow' });
    });

    it('звуки короткие и негромкие — не давят на уши', () => {
        for (const v of Object.values(VOICES)) {
            if (!('synth' in v)) { expect(v.gain ?? 1).toBeLessThanOrEqual(0.6); continue; }
            const end = Math.max(...v.synth.map(e => e.at + e.dur));
            expect(end).toBeLessThanOrEqual(1);
            for (const e of v.synth) expect(e.amp).toBeLessThanOrEqual(0.55);
        }
    });

    it('файлы записей есть в манифесте и на диске (ogg + m4a)', () => {
        const keys = new Set((JSON.parse(readFileSync('public/data/assets.json', 'utf8')).entries as { key: string }[]).map(e => e.key));
        for (const k of VOICE_SAMPLES) {
            expect(keys.has(k), k).toBe(true);
            for (const ext of ['ogg', 'm4a']) expect(existsSync(`public/assets/audio/sfx/${k}.${ext}`), `${k}.${ext}`).toBe(true);
        }
    });

    it('разброс высоты небольшой', () => {
        expect(Math.abs(voiceDetune(() => 0))).toBeLessThanOrEqual(70);
        expect(Math.abs(voiceDetune(() => 1))).toBeLessThanOrEqual(70);
    });
});
