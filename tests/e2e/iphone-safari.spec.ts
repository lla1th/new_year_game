import { expect, test, type Page } from '@playwright/test';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';
import { HOME_HINT_KEY } from '../../src/ui/homeScreenHint';
import { expectNoErrors, openGame } from './helpers';

/** Размеры iPhone с панелями Safari и вырезом. Движок — Chromium: поведение самого Safari этот тест не доказывает. */
test.use({
    viewport: { width: 844, height: 340 }, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
});

async function phone (page: Page, screen: string | null, seen = true) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 47, right: 47, bottom: 21, top: 0 } });
    const fixture = new GameStateModel();
    fixture.levelId = 'SQUARE';
    fixture.screenId = screen;
    fixture.setFlag('SQUARE_REACHED');
    await page.addInitScript(({ key, save, hint }) => {
        Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false });   // как на iPhone
        if (save) localStorage.setItem(key, JSON.stringify(save));
        if (hint) localStorage.setItem(hint, '1');
    }, { key: SAVE_KEY, save: screen ? fixture.toSaveData() : null, hint: seen ? HOME_HINT_KEY : null });
}

test('подсказка «На экран Домой» помещается, закрывается и больше не появляется', async ({ page }) => {
    await phone(page, null, false);
    const game = await openGame(page);
    const hint = page.locator('[data-test=home-hint]');
    await expect(hint).toBeInViewport({ ratio: 0.99, timeout: 60_000 });
    await expect(page.locator('[data-test=home-hint-close]')).toBeInViewport({ ratio: 0.99 });
    await page.screenshot({ path: 'test-results/iphone-hint.png' });
    await page.locator('[data-test=home-hint-close]').tap();
    await expect(hint).toHaveCount(0);
    await page.reload();
    await expect(page.locator('[data-test=menu-start]')).toBeVisible({ timeout: 60_000 });
    await expect(hint).toHaveCount(0);
    expectNoErrors(game.errors);
});

test('сцена во всю высоту, панель выше полосы «Домой», касание рядом с мелким предметом', async ({ page }) => {
    await phone(page, 'tree');
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').tap();
    await game.waitLevel('SQUARE', 'tree');
    const canvas = (await page.locator('canvas').boundingBox())!;
    expect(canvas.height).toBeCloseTo(340, 0);
    const bag = page.locator('[data-test=bag]');
    await bag.tap();   // на телефоне инвентарь открывается кнопкой
    const tray = (await page.locator('[data-test=inventory]').boundingBox())!;
    expect(tray.y + tray.height).toBeLessThanOrEqual(340 - 21 + 0.5);
    await page.screenshot({ path: 'test-results/iphone-scene.png' });
    await bag.tap();
    await expect(page.locator('[data-test=inventory]')).toBeHidden();

    // Ни один слой не разрешает увеличение страницы.
    expect(await page.evaluate(() => [...document.querySelectorAll('html, body, #app, #app *')]
        .map(e => getComputedStyle(e).touchAction).filter(v => /auto|manipulation|pinch/.test(v)))).toEqual([]);

    // Точка мимо мелкой области: мышь её не находит, палец — находит.
    const target = await page.evaluate(() => {
        const s = (window as unknown as { __levelScene?: any }).__levelScene;   // eslint-disable-line @typescript-eslint/no-explicit-any
        for (const h of s.map.hotspots) {
            const xs = h.shape.map((p: { x: number }) => p.x), ys = h.shape.map((p: { y: number }) => p.y);
            const w = Math.max(...xs) - Math.min(...xs);
            const pad = (s.touchSize - w) / 2;
            if (pad < 12) continue;
            const pt = { x: Math.max(...xs) + pad * 0.6, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
            const sx = pt.x - s.cameras.main.scrollX;
            const el = document.elementFromPoint(0, 0) && sx > 0 && sx < 1920;
            if (el && !s.spitzAt(pt) && !s.hotspotAt(pt, true) && s.hotspotAt(pt, true, true)?.id === h.id) return { id: h.id, x: sx, y: pt.y };
        }
        return null;
    });
    expect(target).not.toBeNull();
    await page.touchscreen.tap(canvas.x + canvas.width * target!.x / 1920, canvas.y + canvas.height * target!.y / 1080);
    await expect.poll(() => page.evaluate(() => (window as unknown as { __levelScene?: any }).__levelScene.tapFlash?.id)).toBe(target!.id);   // eslint-disable-line @typescript-eslint/no-explicit-any
    expectNoErrors(game.errors);
});

test('ролик ждёт поворота телефона и возвращения в Safari', async ({ page }) => {
    await phone(page, null);
    await openGame(page);
    await page.locator('[data-test=menu-start]').tap();
    const paused = () => page.locator('video').evaluate((v: HTMLVideoElement) => v.paused);
    await expect(page.locator('video')).toBeVisible({ timeout: 60_000 });
    await expect.poll(paused).toBe(false);

    await page.setViewportSize({ width: 390, height: 700 });
    await expect(page.locator('[data-test=rotate]')).toBeVisible();
    await expect.poll(paused).toBe(true);
    await page.setViewportSize({ width: 844, height: 340 });
    await expect.poll(paused).toBe(false);

    const setHidden = (on: boolean) => page.evaluate(value => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
        document.dispatchEvent(new Event('visibilitychange'));
    }, on);
    await setHidden(true);
    await expect.poll(paused).toBe(true);
    await setHidden(false);
    await expect.poll(paused).toBe(false);

    // Остановила система, страница видна: появляется «▶», касание продолжает ролик.
    await page.locator('video').evaluate((v: HTMLVideoElement) => v.pause());
    await page.locator('[data-test=video-play]').tap();
    await expect.poll(paused).toBe(false);
    await expect(page.locator('[data-test=video-play]')).toHaveCount(0);
});
