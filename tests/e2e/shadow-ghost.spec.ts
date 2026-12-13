import { expect, test } from '@playwright/test';
import { openGame, startNewGame, expectNoErrors } from './helpers';

type Scene = {
    cameras: { main: { scrollX: number; scrollY: number } };
    children: { getByName(n: string): { visible: boolean; x: number; y: number; displayHeight: number } | null };
    shadowEncounter: { catchAt(point: { x: number; y: number }): string | undefined };
};
type DebugWindow = { __levelScene: Scene };

test('Призрак М. выглядывает крупно на 10 секунд, клик по нему — пойман', async ({ page }) => {
    test.setTimeout(180_000);
    const game = await openGame(page);
    await startNewGame(game);
    await page.evaluate(async () => {
        const controller = '/new_year_game/src/game/controller.ts';   // модуль dev-сервера Vite
        const { startLevel } = await import(/* @vite-ignore */ controller) as { startLevel(level: string, screen: string): void };
        startLevel('FOREST', 'path');
    });
    await page.waitForFunction(() => (window as unknown as { __levelScene?: { currentScreenId?: string } }).__levelScene?.currentScreenId === 'path', null, { timeout: 60_000 });
    await game.settle();
    const ghost = () => page.evaluate(() => {
        const s = (window as unknown as DebugWindow).__levelScene;
        const m = s.children.getByName('shadow-sighting');
        return m?.visible ? { x: m.x - s.cameras.main.scrollX, y: m.y - s.cameras.main.scrollY, h: m.displayHeight } : null;
    });
    await expect.poll(ghost, { timeout: 15_000 }).not.toBeNull();
    await page.waitForTimeout(1200);
    const m = (await ghost())!;
    expect(m.h).toBeGreaterThan(200);   // не мелкий
    await page.waitForTimeout(6000);    // спустя 7 с после появления он всё ещё на месте
    expect(await ghost()).not.toBeNull();
    const hiddenHalf = await page.evaluate(({ x, y, h }) => {
        const scene = (window as unknown as DebugWindow).__levelScene;
        const camera = scene.cameras.main;
        return scene.shadowEncounter.catchAt({ x: x + camera.scrollX - 28, y: y + camera.scrollY - h * 0.5 });
    }, m);
    expect(hiddenHalf).toBeUndefined();
    await game.click(m.x + 14, m.y - m.h * 0.5);
    await expect.poll(async () => (await game.state())?.flags.includes('FOREST_SHADOW_SEEN')).toBe(true);
    expect(await ghost()).toBeNull();
    expectNoErrors(game.errors);
});
