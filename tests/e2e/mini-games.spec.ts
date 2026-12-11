import { test } from '@playwright/test';
import { expectNoErrors, openGame, startNewGame } from './helpers';
import { repeatEcho } from './episode';
import { playFrost, playSignals } from './express-puzzles';

test('мини-игры решаются кликами', async ({ page }) => {
    test.setTimeout(240_000);
    const game = await openGame(page);
    await startNewGame(game);
    for (const [id, play] of [['P-SIGNALS', playSignals], ['P-LATCH', repeatEcho], ['P-FROST', playFrost]] as const) {
        await page.evaluate(id => {
            void (window as unknown as { __levelScene: { openPuzzle(id: string): Promise<boolean> } }).__levelScene.openPuzzle(id);
        }, id);
        await game.overlay();
        if (process.env.SHOTS_DIR) await page.screenshot({path: process.env.SHOTS_DIR + '/' + id + '.png'});
        await play(game);
    }
    expectNoErrors(game.errors);
});
