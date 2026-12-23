import { expect, test } from '@playwright/test';
import { expectNoErrors, openGame } from './helpers';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';

/** Первый клик по Сплетникову или Карине — их общий спор, второй — обычное меню. С SHOTS_DIR сохраняет снимки. */
for (const phone of [false, true]) test.describe(phone ? 'телефон' : 'ПК', () => {
    if (phone) test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    const kind = phone ? 'phone' : 'pc';
    for (const [first, x, y] of [['penguin', 2784, 640], ['crow', 2933, 470]] as const) {
        test(`спор на площади: первый клик — ${first}`, async ({ page }) => {
            const fixture = new GameStateModel();
            fixture.levelId = 'SQUARE';
            fixture.screenId = 'square';
            for (const f of ['HOME_SPITZ_FREED', 'HOME_NAME_CHOSEN', 'HOME_LEFT', 'SQUARE_REACHED', 'SQUARE_SHADOW_SEEN'] as const) fixture.setFlag(f);
            await page.addInitScript(({ key, save }) => {
                if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
            }, { key: SAVE_KEY, save: fixture.toSaveData() });
            const game = await openGame(page);
            await page.locator('[data-test=menu-continue]').click();
            await game.waitLevel('SQUARE', 'square');
            // Сразу ставим Ксюшу на правой половине площади, чтобы не идти через всю панораму.
            await page.evaluate(() => (window as unknown as { __levelScene: { placeKsyusha(p: { x: number; y: number }): void } }).__levelScene.placeKsyusha({ x: 2600, y: 900 }));
            await page.waitForFunction(() => {
                const cam = (window as unknown as { __levelScene: { cameras: { main: { scrollX: number } } } }).__levelScene.cameras.main;
                const w = window as unknown as { __prevX?: number };
                const still = w.__prevX !== undefined && Math.abs(w.__prevX - cam.scrollX) < 0.5 && cam.scrollX > 1000;
                w.__prevX = cam.scrollX;
                return still;
            }, null, { polling: 200, timeout: 20_000 });
            const clickWorld = async (wx: number, wy: number) => {
                const left = await page.evaluate(() => (window as unknown as { __levelScene: { cameras: { main: { scrollX: number } } } }).__levelScene.cameras.main.scrollX);
                await game.click(wx - left, wy);
            };
            const dialog = page.locator('[data-test=dialog]');
            await clickWorld(x, y);
            await expect(dialog).toContainText('Карина, слыхала', { timeout: 20_000 });
            if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${kind}-${first}-1.png` });
            // Первый щелчок может лишь допечатать реплику.
            await expect(async () => { await dialog.click(); await expect(dialog).toContainText('Слыхала?', { timeout: 500 }); }).toPass({ timeout: 10_000 });
            await expect(dialog).toContainText('Первая полоса', { timeout: 10_000 });
            if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${kind}-${first}-2.png` });
            // Рамка внизу и не закрывает ворону: её лапы на высоте 520 из 1080.
            const canvas = (await page.locator('canvas').boundingBox())!;
            const box = (await page.locator('[data-test=dialog] .box').boundingBox())!;
            expect((box.y - canvas.y) / canvas.height * 1080).toBeGreaterThan(520);
            await game.settle();
            expect((await game.state())!.flags).toContain('SQUARE_GOSSIP_SEEN');

            await clickWorld(x, y);
            await expect(page.locator('[data-test=talk-menu]')).toBeVisible({ timeout: 20_000 });
            await expect(dialog).toHaveCount(0);
            if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${kind}-${first}-menu.png` });
            expectNoErrors(game.errors);
        });
    }
});
