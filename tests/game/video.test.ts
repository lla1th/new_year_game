import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { bus } from '../../src/events';
import { AudioManager, CROSSFADE_MS, FILM_FADE_MS, setAudio, type SoundLike, type SoundManagerLike } from '../../src/game/audio/AudioManager';
import { playVideo } from '../../src/game/cutscenes/video';

function fakeAudio (elapsed = CROSSFADE_MS) {
    const sounds: SoundLike[] = [];
    const mgr: SoundManagerLike = {
        add: (key, cfg) => {
            const s = { key, volume: cfg.volume ?? 1, isPlaying: false,
                play () { this.isPlaying = true; }, stop () { this.isPlaying = false; }, destroy () {}, setVolume (v: number) { this.volume = v; return this; } };
            sounds.push(s);
            return s;
        },
        play: () => true,
    };
    let t = 0;
    const am = new AudioManager(mgr, () => true, () => t);
    am.unlock();
    am.playMusic('mus_town');
    t += elapsed;
    am.update();
    setAudio(am);
    return { music: () => sounds.find(s => s.key === 'mus_town')!, advance: (ms: number) => { t += ms; am.update(); } };
}


describe('ролик-катсцена', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); setAudio(null); });

    test('игра ждёт video:done, музыка плавно гаснет до ролика, молчит и плавно возвращается', async () => {
        const a = fakeAudio();
        const played: string[] = [];
        const off = bus.on('video:play', ({ id }) => played.push(id));
        let done = false;
        const p = playVideo('intro').then(() => { done = true; });
        a.advance(FILM_FADE_MS / 2);
        await vi.advanceTimersByTimeAsync(FILM_FADE_MS / 2);
        expect(played).toEqual([]);                       // ролик ждёт, пока музыка стихнет
        expect(a.music().volume).toBeCloseTo(0.35);
        a.advance(FILM_FADE_MS / 2);
        await vi.advanceTimersByTimeAsync(FILM_FADE_MS / 2);
        expect(played).toEqual(['intro']);
        expect(a.music().volume).toBe(0);
        expect(done).toBe(false);
        bus.emit('video:done');
        await p;
        expect(a.music().volume).toBe(0);
        a.advance(CROSSFADE_MS / 2);
        expect(a.music().volume).toBeCloseTo(0.35);
        a.advance(CROSSFADE_MS / 2);
        expect(a.music().volume).toBeCloseTo(0.7);
        off();
    });

    test('таймер ролика сработал без кадра игры — музыка уже молчит в момент video:play', async () => {
        const a = fakeAudio();
        const volumes: number[] = [];
        const off = bus.on('video:play', () => volumes.push(a.music().volume));
        const p = playVideo('intro');
        await vi.advanceTimersByTimeAsync(FILM_FADE_MS);
        bus.emit('video:done');
        await p;
        off();
        expect(volumes).toEqual([0]);
    });

    test('ролик без ожидания не даёт только что запущенной музыке нарасти', async () => {
        const a = fakeAudio(0);
        const p = playVideo('street');
        a.advance(100);
        bus.emit('video:done');
        await p;
        expect(a.music().volume).toBe(0);
    });

    test('пропуск со стороны сцены закрывает ролик (video:stop) и не ждёт Vue', async () => {
        fakeAudio();
        let stopped = 0;
        const off = bus.on('video:stop', () => { stopped++; });
        let skip!: () => void;
        const skipped = new Promise<void>(r => { skip = r; });
        const p = playVideo('intro', skipped);
        await vi.advanceTimersByTimeAsync(FILM_FADE_MS);
        skip();
        await p;
        expect(stopped).toBe(1);
        bus.emit('video:done');   // запоздалый done от Vue ничего не ломает
        expect(stopped).toBe(1);
        off();
    });

    test('пропустили, пока гасла музыка: ролик не начинается', async () => {
        const a = fakeAudio();
        const played: string[] = [];
        const off = bus.on('video:play', ({ id }) => played.push(id));
        await playVideo('intro', Promise.resolve());
        await vi.advanceTimersByTimeAsync(FILM_FADE_MS * 2);
        expect(played).toEqual([]);
        a.advance(CROSSFADE_MS);
        expect(a.music().volume).toBeCloseTo(0.7);
        off();
    });
});
