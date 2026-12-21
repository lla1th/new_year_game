import { expect, test, type Locator } from '@playwright/test';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';

/** Check the rendered CSS dimensions, not the unscaled 1920 × 1080 layout units. */
async function expectTouchTarget (locator: Locator) {
    await expect(locator).toBeVisible();
    await expect(locator).toBeInViewport({ ratio: 0.99 });
    const bounds = (await locator.boundingBox())!;
    expect(bounds.width).toBeGreaterThanOrEqual(43.9);
    expect(bounds.height).toBeGreaterThanOrEqual(43.9);
}

for (const viewport of [{ width: 667, height: 375 }, { width: 844, height: 250 }]) {
    test.describe(`сенсорный экран ${viewport.width}×${viewport.height}`, () => {
        test.use({ viewport, isMobile: true, hasTouch: true });

        test('меню, настройки и альбом остаются внутри экрана', async ({ page }) => {
            const fixture = new GameStateModel();
            fixture.setFlag('GAME_COMPLETED');
            fixture.completed = true;
            await page.addInitScript(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), {
                key: SAVE_KEY, save: fixture.toSaveData(),
            });
            await page.goto('./');
            await expect(page.locator('[data-test=main-menu]')).toBeVisible({ timeout: 60_000 });
            expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
            await expectTouchTarget(page.locator('[data-test=menu-start]'));
            await expectTouchTarget(page.locator('[data-test=menu-settings]'));
            const title = (await page.locator('[data-test=adventure-title]').boundingBox())!;
            const settings = (await page.locator('[data-test=menu-settings]').boundingBox())!;
            expect(Math.abs(title.y - (viewport.height - settings.y - settings.height))).toBeLessThan(2);
            await page.locator('[data-test=menu-settings]').tap();
            await expectTouchTarget(page.locator('[data-test=settings-back]'));
            await page.locator('[data-test=settings-back]').tap();
            await page.locator('[data-test=menu-achievements]').tap();
            await expectTouchTarget(page.locator('[data-test=achievements-close]'));
            await page.locator('[data-test=achievements-close]').tap();
            await page.locator('[data-test=menu-artbook]').tap();
            await expectTouchTarget(page.locator('[data-test=artbook-close]'));
            await page.locator('[data-test=artbook-close]').tap();
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
        });
    });
}
