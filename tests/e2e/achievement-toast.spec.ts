import { expect, test } from '@playwright/test';
import { GameStateModel } from '../../src/state/GameStateModel';
import { ACHIEVEMENTS_KEY, SAVE_KEY } from '../../src/state/SaveService';
import { expectNoErrors, openGame } from './helpers';

test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

test('ачивка ждёт окончания реплики и скрывается при открытии следующей', async ({ page }) => {
    const fixture = new GameStateModel();
    fixture.levelId = 'CHAPEL';
    fixture.screenId = 'chapel';
    fixture.setFlag('CHAPEL_BRIEFED');
    await page.addInitScript(({ key, save, achievementsKey }) => {
        localStorage.setItem(key, JSON.stringify(save));
        localStorage.setItem(achievementsKey, JSON.stringify(['snail']));
    }, { key: SAVE_KEY, save: fixture.toSaveData(), achievementsKey: ACHIEVEMENTS_KEY });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').tap();
    await game.waitLevel('CHAPEL', 'chapel');

    await page.evaluate(() => {
        const scene = (window as unknown as { __levelScene: { runScript(steps: unknown[]): Promise<void> } }).__levelScene;
        void scene.runScript([{ setFlag: 'HOME_TANGERINE_EATEN' }, { say: 'ksyusha', key: 'chapel.door.locked' }]);
    });
    const dialog = page.locator('[data-test=dialog]');
    const toast = page.locator('[data-test=achievement-toast]');
    await expect(dialog).toBeVisible();
    await expect(toast).toBeHidden();
    await expect(dialog.locator('.next')).toBeVisible({ timeout: 20_000 });
    await dialog.locator('.next').tap();
    await expect(dialog).toHaveCount(0);
    await expect(toast).toBeVisible();
    await expect(toast).toContainText('Цитрусовая угроза');

    await page.evaluate(() => {
        const scene = (window as unknown as { __levelScene: { runScript(steps: unknown[]): Promise<void> } }).__levelScene;
        void scene.runScript([{ say: 'ksyusha', key: 'chapel.door.locked' }]);
    });
    await expect(dialog).toBeVisible();
    await expect(toast).toBeHidden();
    await expect(dialog.locator('.next')).toBeVisible({ timeout: 20_000 });
    await dialog.locator('.next').tap();
    await expect(dialog).toHaveCount(0);
    await expect(toast).toBeVisible();
    await expect(toast).toContainText('Цитрусовая угроза');
    expectNoErrors(game.errors);
});
