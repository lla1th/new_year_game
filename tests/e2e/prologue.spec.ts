import { test, expect } from '@playwright/test';
import { expectNoErrors, openGame, startNewGame } from './helpers';

/** Сквозная проверка плана 1: старт → (debug) пролог пройден → площадь: записка М1, карта, скрытые районы. */
test('пролог → площадь: записка М1, Блокнот и карта города', async ({ page }) => {
    const game = await openGame(page);
    await expect(page.locator('[data-test=main-menu]')).toBeVisible({ timeout: 60_000 });
    await startNewGame(game);
    expect((await game.state())?.level).toBe('HOME');

    for (const f of ['HOME_SPITZ_FREED', 'HOME_NAME_CHOSEN', 'HOME_NOTEBOOK_GOT', 'HOME_LEFT', 'CHAPEL_BRIEFED', 'TOWER_CABINET_OPEN', 'TOWER_LOUPE_GOT']) {
        await page.locator('[data-test=debug-panel] .toggle').first().click();
        await page.locator('[data-test=dbg-flag]').selectOption(f);
        await page.locator('[data-test=dbg-set]').click();
        await page.locator('[data-test=debug-panel] .toggle').first().click();
    }
    await page.locator('[data-test=debug-panel] .toggle').first().click();
    await page.locator('[data-test=dbg-level]').selectOption('SQUARE');
    await page.locator('[data-test=dbg-goto]').click();
    await page.locator('[data-test=debug-panel] .toggle').first().click();

    // the first visit holds the scene on the spitz line and then on the note, so wait for them directly
    await page.waitForFunction(() => (window as unknown as { __levelScene?: { currentLevel?: { levelId: string } } }).__levelScene?.currentLevel?.levelId === 'SQUARE', null, { timeout: 30_000 });
    const note = page.locator('[data-test=note]');
    for (let i = 0; i < 20 && !(await note.count()); i++) {
        if (await page.locator('[data-test=dialog]').count()) await page.locator('[data-test=dialog]').click();
        await page.waitForTimeout(400);
    }
    await expect(note).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1200);   // листок долетел
    await expect(page.locator('[data-test=note-text]')).toContainText('Не бойся. Духов не бывает.');
    await page.locator('[data-test=note]').click();
    await game.settle();

    await expect(page.locator('[data-test=notebook-btn]')).toBeVisible();
    await page.locator('[data-test=map-btn]').click();
    await expect(page.locator('[data-test=city-map]')).toBeVisible();
    await expect(page.locator('[data-test=map-FACTORY], [data-test=map-area-FAIR], [data-test=map-STATION]')).toHaveCount(0);
    await expect(page.locator('[data-test=map-HOME]')).toBeVisible();
    await page.locator('[data-test=map-close]').click();

    expectNoErrors(game.errors);
});
