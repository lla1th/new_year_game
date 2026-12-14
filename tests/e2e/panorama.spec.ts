import { test, expect } from '@playwright/test';
import { expectNoErrors, hotspotCenter, openGame, startNewGame } from './helpers';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';

/** Камера следует за Ксюшей, клик у правого края попадает в хотспот с учётом прокрутки. */
test('панорама: камера прокручивается, клик у края работает', async ({ page }) => {
    test.setTimeout(240_000);
    const game = await openGame(page);
    await startNewGame(game);
    await page.evaluate(() => (window as unknown as { __levelScene: { runScript(s: unknown[]): Promise<void> } }).__levelScene.runScript([
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'TOWER_CABINET_OPEN' }, { setFlag: 'TOWER_LOUPE_GOT' },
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
    const fairX = 3990 - await scroll();
    await game.act(() => game.click(fairX, 650));
    await game.waitLevel('FAIR');
    expectNoErrors(game.errors);
});

test('фасады на площади показывают место назначения и ведут в локацию', async ({ page }) => {
    const fixture = new GameStateModel();
    fixture.levelId = 'SQUARE';
    fixture.screenId = 'gate';
    fixture.setFlag('SQUARE_REACHED');
    fixture.setFlag('TOWER_CABINET_OPEN');
    await page.addInitScript(({ key, save }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    }, { key: SAVE_KEY, save: fixture.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('SQUARE', 'gate');
    await game.act(() => game.click(...hotspotCenter('square_gate', 'to_square')));
    await game.waitLevel('SQUARE', 'square');
    const scroll = () => page.evaluate(() => (window as unknown as { __levelScene: { cameras: { main: { scrollX: number } } } }).__levelScene.cameras.main.scrollX);
    const hover = async (x: number, y: number) => {
        const bounds = (await page.locator('canvas').boundingBox())!;
        await page.mouse.move(bounds.x + (x - await scroll()) * bounds.width / 1920, bounds.y + y * bounds.height / 1080);
    };
    const label = () => page.evaluate(() => {
        const scene = (window as unknown as { __levelScene: { nameTag?: { visible: boolean; text: string } } }).__levelScene;
        return scene.nameTag?.visible ? scene.nameTag.text : null;
    });
    await hover(3232, 360);
    await expect.poll(label).toBe('Часовня');
    await hover(3682, 240);
    await expect.poll(label).toBe('Городские ворота');
    await hover(3682, 920);
    await expect.poll(label).toBeNull();
    await hover(4250, 400);
    await expect.poll(label).toBe('Ярмарка');
    if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/square_exit_label.png` });
    await expect(page.getByRole('button', { name: 'Часовня' })).toHaveCount(0);
    await game.act(async () => game.click(3232 - await scroll(), 360));
    expect(await game.state()).toMatchObject({ level: 'CHAPEL', screen: 'chapel' });
    expectNoErrors(game.errors);
});

test('проезд Пряни ведёт на отдельный экран под ёлкой с проходом на ярмарку', async ({ page }) => {
    test.setTimeout(180_000);
    const fixture = new GameStateModel();
    fixture.levelId = 'SQUARE';
    fixture.screenId = 'sleigh';
    fixture.setFlag('SQUARE_REACHED');
    fixture.setFlag('SLEIGH_MOVED');
    fixture.setFlag('FACTORY_RECONCILED');
    await page.addInitScript(({ key, save }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    }, { key: SAVE_KEY, save: fixture.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await expect(page.locator('[data-test=video] video')).toHaveAttribute('src', /\/pryanya_ride\.mp4$/, { timeout: 45_000 });
    await page.locator('[data-test=video-skip]').click();
    await game.waitLevel('SQUARE', 'tree');
    expect((await game.state())?.flags).toContain('FACTORY_PRYANYA_RODE');
    const background = () => page.evaluate(() => {
        const scene = (window as unknown as { __levelScene: {
            bgImage: { texture: { key: string }; frame: { width: number } };
        } }).__levelScene;
        return { key: scene.bgImage.texture.key, width: scene.bgImage.frame.width };
    });
    expect(await background()).toEqual({ key: 'bg_square_tree', width: 1920 });
    const wreckAndDriver = await page.evaluate(() => {
        const scene = (window as unknown as { __levelScene: {
            getSprite(name: string): { visible: boolean } | undefined;
        } }).__levelScene;
        return ['sleigh_wreck', 'pryanya_after_ride'].map(name => scene.getSprite(name)?.visible);
    });
    expect(wreckAndDriver).toEqual([true, true]);

    await game.act(() => game.click(...hotspotCenter('square_tree', 'to_square')));
    await game.waitLevel('SQUARE', 'square');
    expect(await background()).toEqual({ key: 'bg_square', width: 4320 });

    const scrollX = await page.evaluate(() => {
        const scene = (window as unknown as { __levelScene: { cameras: { main: { scrollX: number } } } }).__levelScene;
        return scene.cameras.main.scrollX;
    });
    await game.act(() => game.click(2005 - scrollX, 500));
    expect(await game.state()).toMatchObject({ level: 'SQUARE', screen: 'tree' });
    expect(await background()).toEqual({ key: 'bg_square_tree', width: 1920 });
    await game.act(() => game.click(...hotspotCenter('square_tree', 'to_fair')));
    expect(await game.state()).toMatchObject({ level: 'FAIR', screen: 'entrance' });
    expectNoErrors(game.errors);
});
