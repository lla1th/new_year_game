import { playFrost, playSignals } from './express-puzzles';
import { expect, test, type Page } from '@playwright/test';
import { flagOf, SUSPECT_IDS, TOPICS } from '../../src/puzzles/logic/case';
import { CASE_CLUES, CONNECTIONS, stageOf, VERSIONS } from '../../src/puzzles/logic/expressBoard';
import { expectNoErrors, openGame, startNewGame, type Game } from './helpers';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';

type Point = { x: number; y: number };
type DisplayObject = {
    name: string;
    text?: string;
    list?: DisplayObject[];
    getBounds?: () => { centerX: number; centerY: number };
};
type Scene = {
    runScript(steps: unknown[]): Promise<void>;
    map: { hotspots: { id: string; shape: Point[] }[] };
    cameras: { main: { scrollX: number } };
    registryState(): { clues: string[] };
    scene: { get(key: string): { children: { list: DisplayObject[] }; data_: { screen: { busy: boolean } } } };
};

test('в экспрессе табличка над дверью открывает купе, а арка ведёт обратно', async ({ page }) => {
    const fixture = new GameStateModel();
    fixture.levelId = 'STATION';
    fixture.screenId = 'corridor';
    fixture.setFlag('EXPRESS_ENTERED');
    await page.addInitScript(({ key, save }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    }, { key: SAVE_KEY, save: fixture.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('STATION', 'corridor');

    await game.act(() => game.click(528, 272));
    expect(await game.state()).toMatchObject({ level: 'STATION', screen: 'samovarova' });
    await game.act(() => game.click(155, 189));
    expect(await game.state()).toMatchObject({ level: 'STATION', screen: 'corridor' });
    await game.act(() => game.click(1808, 290));
    expect(await game.state()).toMatchObject({ level: 'STATION', screen: 'dining' });
    expectNoErrors(game.errors);
});

function driver(page: Page, game: Game) {
    const spot = (map: string, id: string) => test.step(`${map}: ${id}`, async () => {
        const center = () => page.evaluate(name => {
            const scene = (window as unknown as { __levelScene: Scene }).__levelScene;
            const shape = scene.map.hotspots.find(h => h.id === name)!.shape;
            const mid = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
            return { x: mid(shape.map(p => p.x)) - scene.cameras.main.scrollX, y: mid(shape.map(p => p.y)) };
        }, id);
        let point = await center();
        // Вагон-ресторан длиннее экрана: до дальней двери подходим в несколько шагов.
        for (let n = 0; n < 4 && (point.x > 1900 || point.x < 20); n++) {
            await game.act(() => game.click(point.x < 20 ? 180 : 1790, 1000));
            point = await center();
        }
        return game.act(() => game.click(point.x, point.y));
    });
    const clues = () => page.evaluate(() => (window as unknown as { __levelScene: Scene }).__levelScene.registryState().clues);
    return { spot, clues };
}

test('экспресс: осмотр поезда даёт все находки, снимок оттаивает, табло чинится', async ({ page }) => {
    test.setTimeout(600_000);
    const game = await openGame(page);
    const expectScreen = (screen: string) => expect.poll(async () => (await game.state())?.screen, { timeout: 15_000 }).toBe(screen);
    await startNewGame(game);
    await page.evaluate(() => (window as unknown as { __levelScene: Scene }).__levelScene.runScript([
        ...['HOME_SPITZ_FREED', 'HOME_NAME_CHOSEN', 'HOME_NOTEBOOK_GOT', 'HOME_LEFT', 'CHAPEL_BRIEFED',
            'TOWER_CABINET_OPEN', 'TOWER_LOUPE_GOT', 'SQUARE_REACHED', 'FAIR_LIT', 'SLEIGH_MOVED', 'FACTORY_DONE',
            'EXP_DOOR_PEACOCK', 'EXP_DOOR_PLOMBIR', 'EXP_DOOR_FIFA', 'EXP_GROMOV_BOOK', 'EXP_GROMOV_OPEN', 'EXP_GROMOV_LEFT',
            'EXP_GOSSIP_TAIL', 'EXP_GOSSIP_ICE', 'EXP_GOSSIP_HAT', 'EXP_GOSSIP_KEY', 'EXP_GOSSIP_ALL'].map(setFlag => ({ setFlag })),
        { giveItem: 'ITEM_TRAIN_TICKET' }, { giveItem: 'ITEM_COCOA' }, { goto: { level: 'STATION' } },
    ]));
    await expectScreen('platform');

    const { spot, clues } = driver(page, game);
    await spot('station_platform', 'walrus');
    await spot('station_platform', 'train_door');
    await expectScreen('compartment');
    await spot('train_compartment', 'tea');
    await spot('train_compartment', 'pillow');
    await spot('train_compartment', 'bryuzgin');
    expect(await clues()).not.toContain('CLUE_SNOWFLAKE');
    await spot('train_compartment', 'to_corridor');
    await spot('train_corridor', 'to_platform');
    await expectScreen('platform');
    await spot('station_platform', 'bin');
    expect(await clues()).toContain('CLUE_HOTDOG');
    await spot('station_platform', 'train_door');

    for (const [corridor, door, cabin, evidence] of [
        ['train_corridor', 'door_left', 'samovarova', ['order_drawer', 'saucer']],
        ['train_corridor', 'door_third', 'fifa', ['hat', 'watch_case', 'hatbox']],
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
        if (cabin === 'plombir') {
            await spot('train_plombir', 'snapshot');
            await playFrost(game);
            expect(await clues()).toContain('CLUE_SNAPSHOT');
        }
        await spot(`train_${cabin}`, 'to_corridor');
    }
    await spot('train_corridor_rear', 'station_time');
    await playSignals(game);
    await spot('train_corridor_rear', 'to_dining');
    await expectScreen('dining');
    expect((await game.state())?.flags).toContain('EXPRESS_LEKHA_BRIEFED');
    expect(await clues()).toEqual(expect.arrayContaining([
        'CLUE_TEA_ORDER', 'CLUE_WATCH_CASE', 'CLUE_EARPLUGS', 'CLUE_SLIPPERS', 'CLUE_DINNER_TICKET', 'CLUE_NAPKIN',
    ]));
    expectNoErrors(game.errors);
});

// Перед некоторыми нитями надо спросить пассажира, перед последними — расставить визиты и осмотреть Брюзгина.
const STEPS = [...CONNECTIONS.slice(0, 2), VERSIONS[0], ...CONNECTIONS.slice(2)];
const VISITS_AT = STEPS.findIndex(step => step.flag === 'EXPRESS_LINK_TIME');

for (const finale of [false, true]) test(finale ? 'экспресс: порядок визитов, иней, развязка и звезда от Фифы'
    : 'экспресс: цепочка вопросов к пассажирам и ложная версия', async ({ page }) => {
    test.setTimeout(1_500_000);
    const fixture = new GameStateModel();
    fixture.levelId = 'STATION';
    fixture.screenId = 'dining';
    for (const flag of ['TOWER_LOUPE_GOT', 'STATION_TURNSTILE_OPEN', 'EXPRESS_ENTERED', 'EXPRESS_LEKHA_BRIEFED', 'EXP_GROMOV_BOOK', 'EXP_GOSSIP_TAIL',
        ...SUSPECT_IDS.map(id => flagOf('ASKED', id))] as const) fixture.setFlag(flag);
    for (const clue of CASE_CLUES) if (clue !== 'CLUE_SNOWFLAKE') fixture.addClue(clue);
    const pairs = finale ? STEPS.slice(VISITS_AT) : STEPS.slice(0, VISITS_AT);
    if (finale) {
        for (const { flag } of STEPS.slice(0, VISITS_AT)) fixture.setFlag(flag);
        for (const { flag } of TOPICS) fixture.setFlag(flag);
    }
    await page.addInitScript(({ key, save }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    }, { key: SAVE_KEY, save: fixture.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('STATION', 'dining');
    const { spot, clues } = driver(page, game);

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
        }, { timeout: 30_000 }).toBe(false);
    };
    const ask = async ({ who, clue, flag }: typeof TOPICS[number]) => {
        // В начале вечера маркиз сидит напротив Фифы; пока Ксюша в вагоне, никто не пересаживается.
        await spot('train_dining', who === 'peacock' ? 'peacock_tail' : who);
        await page.locator('[data-test=talk-evidence]').click();
        await game.overlay();
        await hit('ask-card-' + clue);
        await expect.poll(async () => {
            await game.settle();
            return (await game.state())?.flags;
        }, { timeout: 60_000 }).toContain(flag);
        await game.overlayClosed();
    };
    if (!finale) {
        // Пока вопрос о пятне открыт, к Фифе главного вопроса нет.
        await spot('train_dining', 'fifa');
        await expect(page.locator('[data-test=talk-menu]')).toBeVisible();
        await page.locator('[data-test=talk-bye]').click();
        await game.settle();
    }
    await spot('train_dining', 'lekha');
    await game.overlay();
    await expect(control('verdict-node-CLUE_STAIN')).rejects.toThrow('Missing');
    await expect(control('verdict-go')).rejects.toThrow('Missing');
    const inHand = async (id: string) => {
        await hit('verdict-notebook');
        const find = (key: string) => control(key).catch(() => undefined);
        for (let n = 0; n < 6; n++) {
            const paper = await find('verdict-add-' + id);
            if (paper) return paper;
            await hit('hand-next');
        }
        throw new Error('Missing paper ' + id);
    };
    const take = async (id: string) => {
        const paper = await inHand(id);
        await game.click(paper.x, paper.y);
    };
    if (!finale) {
        await take('CLUE_EARPLUGS');
        await hit('verdict-left');
        await game.click(1110, 435);
        expect((await control('verdict-node-CLUE_EARPLUGS')).x).toBeCloseTo(1110, -1);
        expect((await control('verdict-source-CLUE_EARPLUGS')).text).toContain('Белопера');
        await hit('verdict-left');
        const paper = await pointer(await inHand('CLUE_DINNER_TICKET'));
        const drop = await pointer({x: 1310, y: 640});
        await page.mouse.move(paper.x, paper.y);
        await page.mouse.down();
        await page.mouse.move(drop.x, drop.y, {steps: 10});
        await page.mouse.up();
        expect((await control('verdict-node-CLUE_DINNER_TICKET')).x).toBeCloseTo(1310, -1);
        await hit('verdict-node-CLUE_DINNER_TICKET');
        await hit('verdict-right');
        await hit('verdict-node-CLUE_EARPLUGS');
        const savedThreads = () => page.evaluate(() => JSON.parse(localStorage.getItem('onye-save-v1') ?? '{}').expressThreads);
        expect(await savedThreads()).toEqual([['CLUE_DINNER_TICKET', 'CLUE_EARPLUGS']]);
        await hit('verdict-right');
    }
    const placed = new Map<string, number>();
    let seat = 0;
    let group = 0;
    const goTo = async (target: number) => {
        while (group !== target) {
            await hit(group < target ? 'verdict-right' : 'verdict-left');
            group += Math.sign(target - group);
        }
    };
    const seats = [[-530,-220],[-265,-216],[0,-220],[265,-217],[530,-220],[-530,-34],[-265,-32],[0,-36]];
    const leave = async () => { await hit('overlay-close'); await game.overlayClosed(); };
    const board = async () => { await spot('train_dining', 'lekha'); await game.overlay(); };
    for (const [index, { flag, pair: [from, to] }] of pairs.entries()) {
        const topic = TOPICS.find(q => q.record === from);
        if (topic && !(await game.state())?.flags.includes(topic.flag)) {
            await leave();
            await ask(topic);
            await board();
        }
        if (flag === 'EXPRESS_LINK_TIME') {
            await hit('verdict-visits');
            for (const visit of ['plombir', 'ledenchik', 'peacock', 'samovarova', 'fifa']) await hit(`visits-card-${visit}`);
            await hit('visits-go');
            expect((await game.state())?.flags).not.toContain('EXPRESS_VISITS_DONE');
            if (process.env.SHOTS_DIR) await page.screenshot({ path: process.env.SHOTS_DIR + '/visits.png' });
            await hit('visits-slot-0');
            await hit('visits-slot-1');
            for (const visit of ['ledenchik', 'plombir']) await hit(`visits-card-${visit}`);
            await hit('visits-go');
            await waitForBoard();
            expect((await game.state())?.flags).toContain('EXPRESS_VISITS_DONE');
            await leave();
            await spot('train_dining', 'to_corridor');
            await spot('train_corridor', 'door_bryuzgin');
            await spot('train_compartment', 'bryuzgin');
            expect(await clues()).toContain('CLUE_SNOWFLAKE');
            if (process.env.SHOTS_DIR) await page.screenshot({ path: process.env.SHOTS_DIR + '/frost-found.png' });
            await spot('train_compartment', 'to_corridor');
            await spot('train_corridor', 'to_dining');
            await board();
        }
        for (const id of [from, to]) {
            if (placed.has(id)) continue;
            await goTo(Math.floor(seat / seats.length));
            await take(id);
            const [dx, dy] = seats[seat++ % seats.length];
            await game.click(960 + dx, 504 + dy);
            placed.set(id, group);
        }
        if (!finale && index === 0) {
            const start = await pointer(await control(`verdict-node-${from}`));
            const end = await pointer(await control(`verdict-node-${to}`));
            await page.mouse.move(start.x, start.y);
            await page.mouse.down();
            await page.mouse.move(end.x, end.y, { steps: 8 });
            await page.mouse.up();
        } else {
            await goTo(placed.get(from)!);
            await hit(`verdict-node-${from}`);
            await goTo(placed.get(to)!);
            await hit(`verdict-node-${to}`);
        }
        await waitForBoard();
        expect((await game.state())?.flags).toContain(flag);
        if (flag === VERSIONS[0].flag) {
            await goTo(placed.get(to)!);
            await hit(`verdict-node-${to}`);
            await hit('verdict-accuse');
            await expect.poll(async () => (await game.state())?.flags, { timeout: 30_000 }).toContain('EXP_ACCUSED_SAMOVAROVA');
            await waitForBoard();
        }
        if (!finale && index === 0) {
            const saved = await page.evaluate(key => JSON.parse(localStorage.getItem('onye-save-v1') ?? '{}').flags?.[key], flag);
            expect(saved).toBe(true);
            await hit('overlay-close');
            await game.overlayClosed();
            await spot('train_dining', 'lekha');
            await game.overlay();
            expect((await control('verdict-count')).text).toContain('1');
        }
    }
    if (!finale) {
        const seen = new Set<string>((await game.state())!.flags);
        expect(stageOf(flag => seen.has(flag))).toBe('visits');
        expectNoErrors(game.errors);
        return;
    }
    await hit('verdict-go');
    await game.overlayClosed();
    await game.settle();
    expect(await clues()).toContain('CLUE_TWO_SPIRITS');
    expect(await game.inv()).not.toContain('ITEM_STAR');
    await spot('train_dining', 'fifa_finale');
    expect((await game.state())?.flags).toContain('EXPRESS_SOLVED');
    expect(await game.inv()).toContain('ITEM_STAR');
    expectNoErrors(game.errors);
});
