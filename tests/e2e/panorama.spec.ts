import { test, expect } from '@playwright/test';
import { expectNoErrors, openGame, startNewGame } from './helpers';

/** Панорама площади (3840): камера следует за Ксюшей, клик у правого края попадает в хотспот с учётом прокрутки. */
test('панорама: камера прокручивается, клик у края работает', async ({ page }) => {
    test.setTimeout(240_000);
    const game = await openGame(page);
    await startNewGame(game);
    await page.evaluate(() => (window as unknown as { __levelScene: { runScript(s: unknown[]): Promise<void> } }).__levelScene.runScript([
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'TOWER_CABINET_OPEN' },
        { setFlag: 'SQUARE_REACHED' }, { goto: { level: 'SQUARE' } },
    ]));
    await game.waitLevel('SQUARE');
    const scroll = () => page.evaluate(() => (window as unknown as { __levelScene: { cameras: { main: { scrollX: number } } } }).__levelScene.cameras.main.scrollX);
    expect(await scroll()).toBe(0);
    if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/square_left.png` });
    for (const x of [1500, 1700, 1800, 1800, 1800]) {            // идём вправо: пол у края экрана
        await game.act(() => game.click(x, 950));
    }
    expect(await scroll()).toBeGreaterThan(0);
    if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/square_right.png` });
    await game.act(() => game.click(1860, 800));                  // выход на ярмарку у правого края мира
    await game.waitLevel('FAIR');
    expectNoErrors(game.errors);
});
