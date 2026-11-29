import { test, expect } from '@playwright/test';
import { expectNoErrors, openGame, startNewGame } from './helpers';

/** Сквозная проверка плана 1: старт → (debug) пролог пройден → площадь: записка М1, карта, закрытая фабрика. */
test('пролог → площадь: записка М1, Блокнот и карта города', async ({ page }) => {
    const game = await openGame(page);
    await expect(page.locator('[data-test=main-menu]')).toBeVisible();
    await startNewGame(game);
    expect((await game.state())?.level).toBe('HOME');

    for (const f of ['HOME_SPITZ_FREED', 'HOME_NAME_CHOSEN', 'HOME_LEFT', 'CHAPEL_BRIEFED']) {
        await page.locator('[data-test=debug-panel] .toggle').click();
        await page.locator('[data-test=dbg-flag]').selectOption(f);
        await page.locator('[data-test=dbg-set]').click();
        await page.locator('[data-test=debug-panel] .toggle').click();
    }
    await page.locator('[data-test=debug-panel] .toggle').click();
    await page.locator('[data-test=dbg-level]').selectOption('SQUARE');
    await page.locator('[data-test=dbg-goto]').click();
    await page.locator('[data-test=debug-panel] .toggle').click();

    await game.waitLevel('SQUARE');
    await game.settle();   // реплика шпица до записки
    await expect(page.locator('[data-test=note]')).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1200);   // листок долетел
    await expect(page.locator('[data-test=note-text]')).toHaveText('Не бойся. Духов не бывает.');
    await page.locator('[data-test=note]').click();
    await game.settle();

    await expect(page.locator('[data-test=notebook-btn]')).toBeVisible();
    await page.locator('[data-test=map-btn]').click();
    await expect(page.locator('[data-test=city-map]')).toBeVisible();
    await page.locator('[data-test=map-FACTORY]').click();
    await expect(page.locator('[data-test=map-reason]')).toContainText('Переулок перегорожен санями');
    await page.locator('[data-test=map-close]').click();

    expectNoErrors(game.errors);
});
