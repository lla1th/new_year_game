import { test, expect } from '@playwright/test';
import { expectNoErrors, hotspotCenter, openGame } from './helpers';
import { playCage, toCage, turnDone } from './episode';

test('шпиц ходит по башне и освобождает Ксюшу кликами по предметам', async ({ page }) => {
    test.setTimeout(420_000);
    const game = await openGame(page);
    await toCage(game);
    const target = { x: 1460, y: 980 };
    await game.click(1600, 975);
    await game.click(target.x, target.y);
    await page.waitForFunction(({ x, y }) => {
        const scene = (window as unknown as { __levelScene: { spitz: { x: number; y: number } } }).__levelScene;
        return Math.hypot(scene.spitz.x - x, scene.spitz.y - y) < 3;
    }, target);
    await playCage(game);
    await page.waitForFunction(() => (window as unknown as { __levelScene: { registryState(): { flags: Record<string, boolean> } } }).__levelScene.registryState().flags.CAGE_DONE, null, { timeout: 60_000 });
    expect((await game.state())?.flags).toContain('CAGE_DONE');
    expectNoErrors(game.errors);
});

test('перезагрузка посреди эпизода возвращает управление шпицу и ящик на место', async ({ page }) => {
    test.setTimeout(300_000);
    const game = await openGame(page);
    await toCage(game);
    const boxPosition = () => page.evaluate(() => {
        const box = (window as unknown as { __levelScene: { getSprite(n: string): { x: number; y: number } } }).__levelScene.getSprite('box_l');
        return { x: box.x, y: box.y };
    });
    const start = await boxPosition();
    await game.click(...hotspotCenter('tower_mechanism', 'cage_latch'));
    await turnDone(page);
    await game.click(...hotspotCenter('tower_mechanism', 'box_step'));
    await turnDone(page);
    expect(await boxPosition()).not.toEqual(start);
    await page.reload();
    await page.click('[data-test=menu-continue]');
    await page.locator('[data-test=spitz-bar]').waitFor({ timeout: 60_000 });
    expect(await boxPosition()).toEqual(start);
    expect((await game.state())?.flags).not.toContain('CAGE_DONE');
});
