import { expect, test } from '@playwright/test';

const completedSave = {
    version: 3, levelId: 'HOME', screenId: null, flags: { GAME_COMPLETED: true }, inventory: [], parts: [], clues: [],
    notes: [], spitzName: 1, talksSeen: [], completed: true, savedAt: '2026-12-14T00:00:00.000Z',
};

for (const viewport of [{ width: 1280, height: 720 }, { width: 844, height: 390 }]) {
    test(`логотип серии и главное меню (${viewport.width}×${viewport.height})`, async ({ page }) => {
        await page.setViewportSize(viewport);
        if (viewport.width < 1000) {
            await page.addInitScript(save => localStorage.setItem('onye-save-v1', JSON.stringify(save)), completedSave);
        }
        await page.goto('./');
        const title = page.getByRole('heading', { name: 'Приключения Ксюши. Операция: Новый год' });
        await expect(title).toBeVisible({ timeout: 60_000 });
        await expect(title).toContainText('Приключения Ксюши');
        const artwork = title.locator('img');
        await expect(artwork).toHaveCount(1);
        await expect(artwork).toHaveAttribute('src', /\/adventure-title\.png$/);
        await expect.poll(() => artwork.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
        await expect(artwork).toBeInViewport();
        const logoBounds = (await artwork.boundingBox())!;
        expect(Math.abs(logoBounds.x + logoBounds.width / 2 - viewport.width / 2)).toBeLessThan(2);
        await expect(page.locator('[data-test=menu-start]')).toBeInViewport();
        await expect(page.locator('[data-test=menu-settings]')).toBeInViewport();
        const titleBounds = (await title.boundingBox())!;
        const settingsBounds = (await page.locator('[data-test=menu-settings]').boundingBox())!;
        expect(Math.abs(titleBounds.y - (viewport.height - settingsBounds.y - settingsBounds.height))).toBeLessThan(2);
        if (viewport.width < 1000) await expect(page.locator('[data-test=menu-arcade]')).toBeInViewport();

        await page.locator('[data-test=menu-settings]').click();
        await expect(page.locator('[data-test=settings]')).toBeVisible();
        await page.locator('[data-test=settings-back]').click();
        await expect(title).toBeVisible();
    });
}
