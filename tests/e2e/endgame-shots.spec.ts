import { test, expect } from '@playwright/test';
import { openGame, startNewGame } from './helpers';

/** Скриншоты экранов экспресса (оверлеи), леса, пещеры и финала. Вручную: SHOTS_DIR=/path. */
test('скриншоты оверлеев и финальных экранов', async ({ page }) => {
    test.skip(!process.env.SHOTS_DIR, 'только по SHOTS_DIR');
    test.setTimeout(240_000);
    const game = await openGame(page);
    await startNewGame(game);
    const fire = (steps: unknown[]) => page.evaluate(s => { void (window as unknown as { __levelScene: { runScript(s: unknown[]): Promise<void> } }).__levelScene.runScript(s); }, steps);
    const dir = process.env.SHOTS_DIR;
    await fire([
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'TOWER_CABINET_OPEN' }, { setFlag: 'SQUARE_REACHED' },
        { setFlag: 'SLEIGH_MOVED' }, { setFlag: 'FACTORY_DONE' }, { setFlag: 'EXPRESS_ENTERED' }, { setFlag: 'TOWER_LOUPE_GOT' },
        { giveClue: 'CLUE_HOTDOG' }, { giveClue: 'CLUE_KETCHUP' }, { giveClue: 'CLUE_TEA' }, { giveClue: 'CLUE_SNOWFLAKE' }, { giveClue: 'CLUE_SALT' },
        { giveClue: 'CLUE_CAT_HAT' }, { giveClue: 'CLUE_FUR' }, { giveClue: 'CLUE_PAWS' }, { giveClue: 'CLUE_SVETA' }, { giveClue: 'CLUE_TWO_SPIRITS' }, { giveClue: 'CLUE_CAGE' },
        { goto: { level: 'STATION', screen: 'dining' } },
    ]);
    await game.waitLevel('STATION', 'dining');
    for (const id of ['P-ASK-SAMOVAROVA', 'P-VERDICT', 'P-DEDUCE', 'P-COURIER']) {
        await fire([{ openPuzzle: id }]);
        await page.waitForTimeout(1200);
        await page.screenshot({ path: `${dir}/ov_${id}.png` });
        await page.locator('[name=overlay-close]').count();
        await page.evaluate(() => { const s = (window as unknown as { __levelScene: { scene: { get(k: string): { scene: { stop(): void } } } } }).__levelScene; s.scene.get('OverlayScene').scene.stop(); });
        await page.waitForTimeout(300);
    }
    for (const [level, shot] of [['FOREST', 'forest'], ['CAVE', 'cave'], ['SQUARE', 'square']] as const) {
        await fire([{ setFlag: 'GATES_OPEN' }, { setFlag: 'CAVE_FOUND' }, { goto: { level } }]);
        await game.waitLevel(level);
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${dir}/${shot}.png` });
    }
    expect(game.errors.filter(e => !/missing|404|Failed to load resource/.test(e))).toEqual([]);
});
