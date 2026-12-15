import { expect, test } from 'vitest';
import { audioFormat, preloadFiles, selectFiles, videoSrc } from '../../src/game/assets/preload';
import { listPreloadFiles } from '../../tools/preload/vitePlugin';

const files = [
    { path: 'assets/img/a.webp', size: 10 },
    { path: 'assets/audio/music/m.ogg', size: 5 },
    { path: 'assets/audio/music/m.m4a', size: 6 },
    { path: 'assets/video/intro.mp4', size: 20 },
];

test('audioFormat: как Phaser — ogg/vorbis, иначе m4a, иначе ничего', () => {
    expect(audioFormat(t => (t.includes('ogg') ? 'probably' : ''))).toBe('ogg');
    expect(audioFormat(t => (t.includes('m4a') ? 'maybe' : 'no'))).toBe('m4a');
    expect(audioFormat(() => '')).toBeNull();
});

test('selectFiles: звук только в выбранном формате, остальное целиком', () => {
    expect(selectFiles(files, 'ogg').map(f => f.path)).toEqual(['assets/img/a.webp', 'assets/audio/music/m.ogg', 'assets/video/intro.mp4']);
    expect(selectFiles(files, null).map(f => f.path)).toEqual(['assets/img/a.webp', 'assets/video/intro.mp4']);
});

test('preloadFiles: качает всё, ролики — в конце и в blob:, прогресс доходит до 100 %', async () => {
    const asked: string[] = [];
    const fetchFn = (async (url: string) => {
        asked.push(url);
        const size = files.find(f => url.endsWith(f.path))!.size;
        return new Response(new Uint8Array(size));
    }) as unknown as typeof fetch;
    const seen: number[] = [];
    const { failed } = await preloadFiles(selectFiles(files, 'ogg'), { base: '/b/', concurrency: 1, fetchFn, onProgress: l => seen.push(l) });
    expect(failed).toEqual([]);
    expect(asked).toEqual(['/b/assets/img/a.webp', '/b/assets/audio/music/m.ogg', '/b/assets/video/intro.mp4']);
    expect(seen.at(-1)).toBe(35);
    expect(videoSrc('intro')).toMatch(/^blob:/);
    expect(videoSrc('other')).toMatch(/assets\/video\/other\.mp4$/);
});

test('preloadFiles: ошибка файла не держит загрузку', async () => {
    const fetchFn = (async (url: string) => (url.includes('bad') ? new Response('', { status: 404 }) : new Response(new Uint8Array(3)))) as unknown as typeof fetch;
    let last = 0;
    const { failed } = await preloadFiles([{ path: 'bad.webp', size: 7 }, { path: 'ok.webp', size: 3 }], { base: '/', fetchFn, onProgress: l => { last = l; } });
    expect(failed).toEqual(['bad.webp']);
    expect(last).toBe(10);
});

test('список файлов: картинки, звук и ролики из public, без карт и шрифтов', () => {
    const list = listPreloadFiles('public');
    expect(list.some(f => f.path === 'assets/video/intro.mp4' && f.size > 0)).toBe(true);
    expect(list.some(f => f.path.startsWith('assets/audio/') && f.path.endsWith('.ogg'))).toBe(true);
    expect(list.some(f => f.path.startsWith('assets/maps/') || f.path.startsWith('assets/fonts/'))).toBe(false);
});
