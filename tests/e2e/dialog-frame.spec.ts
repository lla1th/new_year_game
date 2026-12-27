import { expect, test } from '@playwright/test';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';
import { expectNoErrors, openGame } from './helpers';

test('короткая и длинная реплики помещаются в компактное окно внизу экрана', async ({ page }) => {
    const fixture = new GameStateModel();
    fixture.levelId = 'CHAPEL';
    fixture.screenId = 'chapel';
    fixture.setFlag('CHAPEL_BRIEFED');
    await page.addInitScript(({ key, save }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    }, { key: SAVE_KEY, save: fixture.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('CHAPEL', 'chapel');

    await page.evaluate(() => {
        const scene = (window as unknown as { __levelScene: { runScript(steps: unknown[]): Promise<void> } }).__levelScene;
        void scene.runScript([
            { say: 'ksyusha', key: 'chapel.door.locked' },
            { say: 'snail', key: 'chapel.snail.riddle.1' },
        ]);
    });
    const box = page.locator('[data-test=dialog] .box');
    const text = page.locator('[data-test=dialog-text]');
    const next = box.locator('.next');
    await expect(next).toBeVisible({ timeout: 20_000 });
    const height = await box.evaluate((el: HTMLElement) => el.offsetHeight);
    expect(height).toBeLessThan(270);
    expect(await box.evaluate(el => el.getBoundingClientRect().top / innerHeight)).toBeGreaterThan(0.7);
    if (process.env.SHOTS_DIR) await box.screenshot({ path: `${process.env.SHOTS_DIR}/dialog-short.png`, animations: 'disabled' });

    await next.click();
    await expect(next).toBeVisible({ timeout: 20_000 });
    await expect(text).toContainText('Кто гасит свет');
    expect(await box.evaluate((el: HTMLElement) => el.offsetHeight)).toBe(height);
    expect(await text.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    if (process.env.SHOTS_DIR) await box.screenshot({ path: `${process.env.SHOTS_DIR}/dialog-long.png`, animations: 'disabled' });

    await page.setViewportSize({ width: 844, height: 390 });
    await expect.poll(() => box.evaluate(el => el.getBoundingClientRect().right)).toBeLessThan(844);
    expect(await box.evaluate(el => el.getBoundingClientRect().height / innerHeight)).toBeLessThan(0.3);
    expect(await text.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    if (process.env.SHOTS_DIR) await box.screenshot({ path: `${process.env.SHOTS_DIR}/dialog-long-narrow.png`, animations: 'disabled' });
    await next.click();
    await expect(box).toHaveCount(0);
    expectNoErrors(game.errors);
});
