import { test } from '@playwright/test';
import { openGame, startNewGame } from './helpers';

/** Скриншоты экранов вокзала и экспресса (для визуальной проверки разметки). Запускается вручную: SHOTS_DIR=/path. */
test('скриншоты вокзала и экспресса', async ({ page }) => {
    test.skip(!process.env.SHOTS_DIR, 'только по SHOTS_DIR');
    test.setTimeout(240_000);
    const game = await openGame(page);
    await startNewGame(game);
    const run = (steps: unknown[]) => page.evaluate(s => (window as unknown as { __levelScene: { runScript(s: unknown[]): Promise<void> } }).__levelScene.runScript(s), steps);
    await run([{ setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'TOWER_CABINET_OPEN' }, { setFlag: 'SQUARE_REACHED' }, { setFlag: 'SLEIGH_MOVED' }, { setFlag: 'FACTORY_DONE' }, { setFlag: 'EXPRESS_ENTERED' }, { setFlag: 'TOWER_LOUPE_GOT' }]);
    for (const [level, screen] of [['STATION', 'platform'], ['STATION', 'corridor'], ['STATION', 'compartment'], ['STATION', 'dining']] as const) {
        await run([{ goto: { level, screen } }]);
        await game.waitLevel(level, screen);
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${process.env.SHOTS_DIR}/${screen}.png` });
    }
});
