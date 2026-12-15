import { describe, expect, test } from 'vitest';
import { silentWav } from '../../src/ui/audioSession';

describe('беззвучная петля для iPhone', () => {
    test('правильный WAV: заголовок и тишина', () => {
        const wav = silentWav();
        const text = (at: number, n: number) => String.fromCharCode(...wav.slice(at, at + n));
        const v = new DataView(wav.buffer);
        expect(text(0, 4)).toBe('RIFF');
        expect(text(8, 4)).toBe('WAVE');
        expect(text(36, 4)).toBe('data');
        expect(v.getUint32(4, true)).toBe(wav.length - 8);
        expect(v.getUint32(40, true)).toBe(wav.length - 44);
        expect(wav.slice(44).every(b => b === 128)).toBe(true);
    });
});
