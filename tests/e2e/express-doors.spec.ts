import { expect, test } from '@playwright/test';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';
import { expectNoErrors, openGame } from './helpers';

type Scene = { map: { hotspots: { id: string; shape: { x: number; y: number }[] }[] }; cameras: { main: { scrollX: number } } };

test('экспресс: три запертых купе открываются мышью и предметами', async ({ page }) => {
    test.setTimeout(600_000);
    const fixture = new GameStateModel();
    fixture.levelId = 'STATION';
    fixture.screenId = 'corridor';
    fixture.addItem('ITEM_COCOA');
    for (const flag of ['TOWER_LOUPE_GOT', 'STATION_TURNSTILE_OPEN', 'EXPRESS_ENTERED', 'EXPRESS_LEKHA_BRIEFED', 'EXP_GOSSIP_TAIL'] as const) fixture.setFlag(flag);
    await page.addInitScript(({ key, save }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    }, { key: SAVE_KEY, save: fixture.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('STATION', 'corridor');

    const center = (id: string) => page.evaluate(name => {
        const scene = (window as unknown as { __levelScene: Scene }).__levelScene;
        const shape = scene.map.hotspots.find(h => h.id === name)!.shape;
        const mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
        return { x: mid(shape.map(p => p.x)) - scene.cameras.main.scrollX, y: mid(shape.map(p => p.y)) };
    }, id);
    /** Нажать на объект или перетащить на него предмет; на длинных экранах сначала подойти. */
    const spot = (id: string, item?: string) => test.step(item ? `${item} → ${id}` : id, async () => {
        let point = await center(id);
        for (let n = 0; n < 5 && (point.x > 1880 || point.x < 40); n++) {
            await game.act(() => game.click(point.x < 40 ? 180 : 1740, 1000));
            point = await center(id);
        }
        if (item) {
            const slot = await game.slot(item);
            expect(slot, item).toBeGreaterThanOrEqual(0);
            await game.act(() => game.drag(slot, point.x, point.y));
        } else await game.act(() => game.click(point.x, point.y));
    });
    const screen = async (name: string) => expect.poll(async () => (await game.state())?.screen, { timeout: 15_000 }).toBe(name);
    const flag = async (name: string) => expect((await game.state())?.flags).toContain(name);
    const shot = async (name: string) => { if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${name}.png` }); };

    await spot('door_third');
    await screen('corridor');
    await flag('EXP_SEEN_FIFA');
    await shot('front');
    await spot('door_left');
    await screen('samovarova');
    await shot('bucket');
    await spot('bucket');
    await spot('to_corridor');
    await spot('to_platform');
    await screen('platform');
    await spot('snow_edge');
    await flag('EXP_BUCKET_FILLED');
    await shot('snow');
    await spot('train_door');
    await spot('to_dining');
    await screen('dining');
    await spot('plombir', 'ITEM_BUCKET_SNOW');
    expect(await game.inv()).toEqual(['ITEM_COCOA', 'ITEM_PEACOCK_KEY', 'ITEM_BUCKET_WATER']);
    await shot('dining');
    await spot('samovarova', 'ITEM_BUCKET_WATER');
    await flag('EXP_HEATER_GOT');
    await spot('to_corridor_rear');
    await screen('corridor_rear');
    await shot('rear');
    await spot('door_plombir', 'ITEM_COCOA');
    await spot('door_plombir', 'ITEM_HEATER');
    await flag('EXP_DOOR_PLOMBIR');
    await screen('plombir');
    await spot('to_corridor');
    await screen('corridor_rear');
    await shot('icicle');
    await spot('icicle');
    await spot('door_peacock', 'ITEM_PEACOCK_KEY');
    await screen('peacock');
    await shot('feather');
    await spot('feather');
    await spot('to_corridor');
    await spot('to_dining');
    await screen('dining');
    await spot('cane', 'ITEM_ICICLE');
    await flag('EXP_CANE_TAKEN');
    await spot('fifa', 'ITEM_FEATHER');
    expect(await game.inv()).toEqual(['ITEM_COCOA', 'ITEM_CANDY_KEY']);
    await spot('to_corridor');
    await screen('corridor');
    await spot('door_third', 'ITEM_CANDY_KEY');
    await screen('fifa');
    expect(await game.inv()).toEqual(['ITEM_COCOA']);
    expectNoErrors(game.errors);
});
