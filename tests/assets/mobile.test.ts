import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { fitTexture, parseMobileAssets, pixelScale, wantsMobileAssets, type FrameLike, type TextureLike } from '../../src/game/assets/mobile';
import { selectFiles } from '../../src/game/assets/preload';

/** Кадр, который запоминает свой размер и место (как Phaser.Textures.Frame в той мере, что нужна). */
function frame(x: number, y: number, w: number, h: number): FrameLike & { w: number; h: number; uv: number } {
    return {
        cutX: x, cutY: y, w, h, uv: 0,
        setSize(width, height, nx = 0, ny = 0) { this.w = width; this.h = height; this.cutX = nx; this.cutY = ny; this.uv++; },
        updateUVs() { this.uv++; },
    };
}

describe('копии для телефона', () => {
    test('лист кадров: кадры копии возвращаются в исходную сетку', () => {
        // Исходник 2 × 1 кадра по 300 × 450, копия — кадры 200 × 300.
        const frames = { __BASE: frame(0, 0, 400, 300), 0: frame(0, 0, 200, 300), 1: frame(200, 0, 200, 300) };
        const texture: TextureLike = { source: [{ width: 400, height: 300 }], frames };
        fitTexture(texture, 'spritesheet', { path: 'm/x.webp', width: 600, height: 450, frameWidth: 200, frameHeight: 300 }, { frameWidth: 300, frameHeight: 450 });
        expect(texture.source[0]).toMatchObject({ width: 600, height: 450 });
        expect(frames.__BASE).toMatchObject({ cutX: 0, cutY: 0, w: 600, h: 450 });
        expect(frames[1]).toMatchObject({ cutX: 300, cutY: 0, w: 300, h: 450 });
    });

    test('атлас: кадры уже в исходных координатах — только пересчёт UV', () => {
        const frames = { __BASE: frame(0, 0, 100, 50), walk: frame(10, 20, 30, 40) };
        const texture: TextureLike = { source: [{ width: 100, height: 50 }], frames };
        fitTexture(texture, 'atlas', { path: 'm/a.webp', width: 150, height: 75 }, {});
        expect(frames.walk).toMatchObject({ cutX: 10, cutY: 20, w: 30, h: 40, uv: 1 });
        expect(frames.__BASE).toMatchObject({ w: 150, h: 75 });
    });

    test('доля пикселей картинки к размеру текстуры', () => {
        expect(pixelScale({ width: 600, height: 450, image: { width: 400, height: 300 } })).toEqual({ x: 2 / 3, y: 2 / 3 });
        expect(pixelScale({ width: 600, height: 450, image: { width: 600, height: 450 } })).toEqual({ x: 1, y: 1 });
    });

    test('копии — на телефоне, ?mobile= переключает вручную', () => {
        expect(wantsMobileAssets('', true)).toBe(true);
        expect(wantsMobileAssets('', false)).toBe(false);
        expect(wantsMobileAssets('?mobile=1', false)).toBe(true);
        expect(wantsMobileAssets('?mobile=0', true)).toBe(false);
    });

    test('докачка: на телефоне вместо исходника — копия, на компьютере копии не качаются', () => {
        const files = [
            { path: 'assets/img/bg.webp', size: 10 }, { path: 'assets/m/img/bg.webp', size: 4 },
            { path: 'assets/img/icon.png', size: 1 },
            { path: 'assets/video/intro.mp4', size: 20 }, { path: 'assets/m/video/intro.mp4', size: 8 },
        ];
        const mobile = parseMobileAssets({ pictures: { 'img/bg.webp': { path: 'm/img/bg.webp', width: 9, height: 9 } }, videos: { intro: 'x' } });
        expect(selectFiles(files, 'ogg', mobile).map(f => f.path))
            .toEqual(['assets/m/img/bg.webp', 'assets/img/icon.png', 'assets/m/video/intro.mp4']);
        expect(selectFiles(files, 'ogg', null).map(f => f.path))
            .toEqual(['assets/img/bg.webp', 'assets/img/icon.png', 'assets/video/intro.mp4']);
    });
});

describe('файлы копий (tools/assets/make_mobile.py)', () => {
    const json = JSON.parse(readFileSync(new URL('../../public/data/assets-mobile.json', import.meta.url), 'utf8'));
    const at = (p: string) => new URL(`../../public/assets/${p}`, import.meta.url);
    const sha = (p: string) => createHash('sha1').update(readFileSync(at(p))).digest('hex').slice(0, 12);

    test('копия есть и сделана из текущего исходника (заменили картинку — запустите make_mobile.py)', () => {
        const stale: string[] = [];
        for (const [src, c] of Object.entries(json.pictures as Record<string, { path: string; source: string }>)) {
            if (!existsSync(at(c.path)) || !existsSync(at(src)) || sha(src) !== c.source) stale.push(src);
        }
        for (const [id, s] of Object.entries(json.videos as Record<string, string>)) {
            if (!existsSync(at(`m/video/${id}.mp4`)) || !existsSync(at(`video/${id}.mp4`)) || sha(`video/${id}.mp4`) !== s) stale.push(`video/${id}`);
        }
        expect(stale).toEqual([]);
    });
});
