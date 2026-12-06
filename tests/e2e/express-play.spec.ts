import { expect, test } from '@playwright/test';
import { CONNECTIONS, VERDICT_LINKS } from '../../src/puzzles/logic/expressBoard';
import { expectNoErrors, hotspotCenter, openGame, startNewGame } from './helpers';

type Point = { x: number; y: number };
type DisplayObject = {
    name: string;
    text?: string;
    list?: DisplayObject[];
    getBounds?: () => { centerX: number; centerY: number };
};
type Scene = {
    runScript(steps: unknown[]): Promise<void>;
    cameras: { main: { scrollX: number } };
    registryState(): { clues: string[] };
    scene: { get(key: string): { children: { list: DisplayObject[] }; data_: { screen: { busy: boolean } } } };
};

test('экспресс: шесть купе, проверка нитей, сохранённый вывод и звезда от Лёхи', async ({ page }) => {
    test.setTimeout(600_000);
    const game = await openGame(page);
    const expectScreen = (screen: string) => expect.poll(async () => (await game.state())?.screen, { timeout: 15_000 }).toBe(screen);
    await startNewGame(game);
    await page.evaluate(() => (window as unknown as { __levelScene: Scene }).__levelScene.runScript([
        ...['HOME_SPITZ_FREED', 'HOME_NAME_CHOSEN', 'HOME_NOTEBOOK_GOT', 'HOME_LEFT', 'CHAPEL_BRIEFED',
            'TOWER_CABINET_OPEN', 'SQUARE_REACHED', 'FAIR_LIT', 'SLEIGH_MOVED', 'FACTORY_DONE'].map(setFlag => ({ setFlag })),
        { giveItem: 'ITEM_TRAIN_TICKET' }, { giveItem: 'ITEM_COCOA' }, { goto: { level: 'STATION' } },
    ]));
    await expectScreen('platform');

    const spot = (map: string, id: string) => test.step(`${map}: ${id}`, async () => {
        const [x, y] = hotspotCenter(map, id);
        const offset = () => page.evaluate(() => (window as unknown as { __levelScene: Scene }).__levelScene.cameras.main.scrollX);
        let local = x - await offset();
        if (local > 1900) {
            await game.act(() => game.click(1790, 1000));
            local = x - await offset();
        }
        return game.act(() => game.click(local, y));
    });
    const clues = () => page.evaluate(() => (window as unknown as { __levelScene: Scene }).__levelScene.registryState().clues);
    await spot('station_platform', 'walrus');
    await spot('station_platform', 'train_door');
    await expectScreen('compartment');
    for (const id of ['tea', 'pillow']) await spot('train_compartment', id);
    await spot('train_compartment', 'to_corridor');
    await spot('train_corridor', 'to_platform');
    await expectScreen('platform');
    await spot('station_platform', 'bin');
    expect(await clues()).toContain('CLUE_HOTDOG');
    await spot('station_platform', 'train_door');

    for (const [corridor, door, cabin, evidence] of [
        ['train_corridor', 'door_left', 'samovarova', ['order_drawer', 'saucer']],
        ['train_corridor', 'door_third', 'fifa', ['hat', 'watch_case']],
        ['train_corridor_rear', 'door_peacock', 'peacock', ['music_stand', 'earplug_packet']],
        ['train_corridor_rear', 'door_plombir', 'plombir', ['sandals', 'slippers']],
        ['train_corridor_rear', 'door_ledenchik', 'ledenchik', ['wrapper']],
    ] as const) {
        if ((await game.state())?.screen === 'corridor' && corridor === 'train_corridor_rear') {
            await spot('train_corridor', 'to_dining');
            for (const id of ['napkin', 'dinner_ticket']) await spot('train_dining', id);
            await spot('train_dining', 'to_corridor_rear');
        }
        await spot(corridor, door);
        await expectScreen(cabin);
        for (const id of evidence) await spot(`train_${cabin}`, id);
        await spot(`train_${cabin}`, 'to_corridor');
    }
    await spot('train_corridor_rear', 'station_time');
    await spot('train_corridor_rear', 'to_dining');
    await expectScreen('dining');
    expect((await game.state())?.flags).toContain('EXPRESS_LEKHA_BRIEFED');
    expect(await clues()).toEqual(expect.arrayContaining([
        'CLUE_TEA_ORDER', 'CLUE_WATCH_CASE', 'CLUE_EARPLUGS', 'CLUE_SLIPPERS', 'CLUE_DINNER_TICKET', 'CLUE_NAPKIN',
    ]));
    await spot('train_dining', 'lekha');
    await game.overlay();

    const control = (name: string) => page.evaluate((name) => {
        const level = (window as unknown as { __levelScene: Scene }).__levelScene;
        const seek = (objects: DisplayObject[]): DisplayObject | undefined => {
            for (const object of objects) {
                if (object.name === name) return object;
                const child = object.list && seek(object.list);
                if (child) return child;
            }
        };
        const object = seek(level.scene.get('OverlayScene').children.list);
        const bounds = object?.getBounds?.();
        if (!bounds) throw new Error(`Missing board control ${name}`);
        return { x: bounds.centerX, y: bounds.centerY, text: object?.text };
    }, name);
    const hit = async (name: string) => {
        const { x, y } = await control(name);
        await game.click(x, y);
    };
    const pointer = async ({ x, y }: Point): Promise<Point> => {
        const bounds = (await page.locator('canvas').boundingBox())!;
        return { x: bounds.x + x * bounds.width / 1920, y: bounds.y + y * bounds.height / 1080 };
    };
    const waitForBoard = async () => {
        await expect.poll(async () => {
            await game.settle();
            return page.evaluate(() => (window as unknown as { __levelScene: Scene }).__levelScene.scene.get('OverlayScene').data_.screen.busy);
        }).toBe(false);
    };
    await hit('verdict-leads');
    await hit('verdict-back');
    await hit('verdict-node-CLUE_SALT');
    await hit('verdict-node-CLUE_STAIN');
    expect((await control('verdict-connections')).text).toContain('0 / 3');

    const required = CONNECTIONS.filter(({ flag }) => VERDICT_LINKS.includes(flag));
    for (const [index, { flag, pair: [from, to] }] of required.entries()) {
        if (index === 0) {
            const start = await pointer(await control(`verdict-node-${from}`));
            const end = await pointer(await control(`verdict-node-${to}`));
            await page.mouse.move(start.x, start.y);
            await page.mouse.down();
            await page.mouse.move(end.x, end.y, { steps: 8 });
            await page.mouse.up();
        } else {
            await hit(`verdict-node-${from}`);
            await hit(`verdict-node-${to}`);
        }
        await waitForBoard();
        expect((await game.state())?.flags).toContain(flag);
        if (index === 0) {
            const saved = await page.evaluate(key => JSON.parse(localStorage.getItem('onye-save-v1') ?? '{}').flags?.[key], flag);
            expect(saved).toBe(true);
            await hit('overlay-close');
            await game.overlayClosed();
            await spot('train_dining', 'lekha');
            await game.overlay();
            expect((await control('verdict-connections')).text).toContain('1 / 3');
        }
    }
    await hit('verdict-go');
    await hit('verdict-conclude-attack');
    expect((await game.state())?.flags).not.toContain('EXPRESS_VERDICT');
    await hit('verdict-conclude-freeze');
    await game.overlayClosed();
    await game.settle();
    expect(await clues()).toContain('CLUE_TWO_SPIRITS');
    expect(await game.inv()).not.toContain('ITEM_STAR');
    await spot('train_dining', 'fifa_finale');
    expect((await game.state())?.flags).toContain('EXPRESS_SOLVED');
    expect(await game.inv()).toContain('ITEM_STAR');
    expectNoErrors(game.errors);
});
