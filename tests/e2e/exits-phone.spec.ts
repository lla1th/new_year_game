import { expect, test } from '@playwright/test';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';
import { expectNoErrors, openGame } from './helpers';

test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

test('касание дорожки под ёлкой ведёт на ярмарку', async ({ page }) => {
    const fixture = new GameStateModel();
    fixture.levelId = 'SQUARE';
    fixture.screenId = 'tree';
    fixture.setFlag('SQUARE_REACHED');
    await page.addInitScript(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), {
        key: SAVE_KEY, save: fixture.toSaveData(),
    });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').tap();
    await game.waitLevel('SQUARE', 'tree');
    await expect(page.getByRole('button', { name: 'Ярмарка' })).toHaveCount(0);
    const bounds = (await page.locator('canvas').boundingBox())!;
    await game.act(() => page.touchscreen.tap(bounds.x + bounds.width * 1280 / 1920, bounds.y + bounds.height * 675 / 1080));
    expect(await game.state()).toMatchObject({ level: 'FAIR', screen: 'entrance' });
    expectNoErrors(game.errors);
});
