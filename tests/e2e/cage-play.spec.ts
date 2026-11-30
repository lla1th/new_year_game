import { test, expect } from '@playwright/test';
import { expectNoErrors, openGame } from './helpers';
import { gridPoint } from '../../src/puzzles/logic/cage';
import { clickOffsetFor } from '../../src/game/scenes/SpitzEpisode';
import { playCage, toCage } from './episode';

test('эпизод за шпица: нюх, лесенка из коробок, лай наверху, стопор — Ксюша свободна', async ({ page }) => {
    test.setTimeout(420_000);
    const game = await openGame(page);
    await toCage(game);
    await playCage(game);
    await page.waitForFunction(() => (window as unknown as { __levelScene: { registryState(): { flags: Record<string, boolean> } } }).__levelScene.registryState().flags.CAGE_DONE, null, { timeout: 60_000 });
    expect((await game.state())?.flags).toContain('CAGE_DONE');
    expectNoErrors(game.errors);
});

test('перезагрузка посреди эпизода: снова управление шпицем, коробки на старте', async ({ page }) => {
    test.setTimeout(300_000);
    const game = await openGame(page);
    await toCage(game);
    const start = gridPoint(1, 2);
    const off = clickOffsetFor('back');
    await game.click(start.x + off.x, start.y + off.y);   // сдвинули среднюю коробку
    await page.waitForTimeout(1500);
    await page.reload();
    await page.click('[data-test=menu-continue]');
    await page.locator('[data-test=spitz-bar]').waitFor({ timeout: 60_000 });
    const pos = await page.evaluate(() => { const s = (window as unknown as { __levelScene: { getSprite(n: string): { x: number; y: number } } }).__levelScene.getSprite('box_m'); return { x: s.x, y: s.y }; });
    expect(pos).toEqual(start);
    expect((await game.state())?.flags).not.toContain('CAGE_DONE');
});
