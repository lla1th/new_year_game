import { test, expect, type Page } from '@playwright/test';
import { openGame, hotspotCenter } from './helpers';
import { fire } from './episode';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';

type GateScene = {
    mapStatus: { cutscene: boolean };
    getSprite(name: string): { visible: boolean; alpha: number } | undefined;
};

const gateView = (page: Page) => page.evaluate(() => {
    const scene = (window as unknown as { __levelScene: GateScene }).__levelScene;
    return ['gate_closed', 'gate_open', 'owl', 'owl_awake'].map(name => scene.getSprite(name)?.visible);
});

for (const skip of [false, true]) {
    test(`городские ворота: ${skip ? 'пропуск' : 'обычный просмотр'}, сохранение и возврат из леса`, async ({ page }) => {
        const fixture = new GameStateModel();
        fixture.levelId = 'SQUARE';
        fixture.screenId = 'gate';
        fixture.spitzName = 1;
        fixture.setFlag('HOME_SPITZ_FREED');
        fixture.setFlag('SQUARE_REACHED');
        fixture.setFlag('SQUARE_STAR_LIT');
        await page.addInitScript(({ key, save }) => {
            if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
        }, { key: SAVE_KEY, save: fixture.toSaveData() });
        const game = await openGame(page);
        await page.locator('[data-test=menu-continue]').click();
        await game.waitLevel('SQUARE', 'gate');
        const gate = hotspotCenter('square_gate', 'gate');
        await game.act(() => game.click(...gate));
        expect(await game.state()).toMatchObject({ level: 'SQUARE', screen: 'gate' });
        expect((await game.state())?.flags).not.toContain('GATES_OPEN');

        await fire(page, [{ setFlag: 'DEDUCED' }]);
        await game.settle();
        expect(await gateView(page)).toEqual([true, false, true, false]);
        const watching = page.waitForFunction(skip => {
            const scene = (window as unknown as { __levelScene: GateScene }).__levelScene;
            const open = scene.getSprite('gate_open');
            if (!scene.mapStatus.cutscene || !open?.visible || open.alpha <= 0 || open.alpha >= 1) return false;
            if (skip) {
                // Нажимаем в том же кадре, пока короткий переход ещё идёт.
                const canvas = document.querySelector('canvas')!;
                const bounds = canvas.getBoundingClientRect();
                canvas.dispatchEvent(new MouseEvent('mousedown', {
                    bubbles: true, button: 0, buttons: 1,
                    clientX: bounds.left + bounds.width * 1810 / 1920,
                    clientY: bounds.top + bounds.height * 1030 / 1080,
                }));
                return !scene.mapStatus.cutscene;
            }
            return true;
        }, skip, { timeout: 30_000 });
        await game.click(...(skip ? hotspotCenter('square_gate', 'owl') : gate));
        const settled = game.settle();
        await watching;
        await settled;
        expect((await game.state())?.flags).toContain('GATES_OPEN');
        expect(await gateView(page)).toEqual([false, true, false, true]);
        expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), SAVE_KEY)).toMatchObject({
            levelId: 'SQUARE', screenId: 'gate', flags: { GATES_OPEN: true },
        });

        await page.reload();
        await page.locator('[data-test=menu-continue]').click();
        await game.waitLevel('SQUARE', 'gate');
        expect(await gateView(page)).toEqual([false, true, false, true]);
        await game.click(...hotspotCenter('square_gate', 'owl'));
        await expect(page.locator('[data-test=dialog]')).toBeVisible({ timeout: 20_000 });
        await game.settle();
        expect(await game.state()).toMatchObject({ level: 'SQUARE', screen: 'gate' });
        await game.act(() => game.click(...hotspotCenter('square_gate', 'to_forest')));
        expect(await game.state()).toMatchObject({ level: 'FOREST', screen: 'path' });
        await game.act(() => game.click(...hotspotCenter('forest_path', 'to_square')));
        expect(await game.state()).toMatchObject({ level: 'SQUARE', screen: 'gate' });
        expect(await gateView(page)).toEqual([false, true, false, true]);
    });
}
