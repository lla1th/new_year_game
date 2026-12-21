import { describe, expect, it } from 'vitest';
import { compactRailsFit, frameLayout, railsFit } from '../../src/ui/stage';

const fit = (w: number, h: number) => {
    const f = frameLayout(w, h);
    return railsFit(f.scale, f.offsetX, f.frameHeight);
};

describe('рамка интерфейса на весь экран', () => {
    it('16:9 — рамка совпадает со сценой', () => {
        expect(frameLayout(1280, 720)).toMatchObject({ frameWidth: 1920, frameHeight: 1080, offsetX: 0, offsetY: 0 });
    });

    it('широкий телефон — поля по бокам, 16:10 — сверху и снизу', () => {
        const phone = frameLayout(844, 390);
        expect(phone.frameHeight).toBeCloseTo(1080);
        expect(phone.offsetX).toBeGreaterThan(200);
        const monitor = frameLayout(1440, 900);
        expect(monitor.offsetX).toBeCloseTo(0);
        expect(monitor.offsetY).toBeCloseTo(60);
    });

    it('«рельсы» — только когда поля по бокам вмещают столбики', () => {
        expect(fit(844, 390)).toBe(true);    // iPhone 12–15
        expect(fit(800, 360)).toBe(true);    // Android 20:9
        expect(fit(2560, 1080)).toBe(true);  // монитор 21:9
        expect(fit(667, 375)).toBe(false);   // телефон 16:9
        expect(fit(1440, 900)).toBe(false);  // ноутбук 16:10
        expect(fit(1024, 768)).toBe(false);  // планшет 4:3
        expect(fit(844, 250)).toBe(false);   // слишком низко (панели браузера): нижняя панель
    });

    it('низкий широкий телефон — две компактные колонки вместо перекрытия сцены', () => {
        const short = frameLayout(844, 250);
        expect(railsFit(short.scale, short.offsetX, short.frameHeight)).toBe(false);
        expect(compactRailsFit(short.scale, short.offsetX, short.frameHeight)).toBe(true);
        const narrow = frameLayout(667, 375);
        expect(compactRailsFit(narrow.scale, narrow.offsetX, narrow.frameHeight)).toBe(false);
    });
});
