import { field, playHide, playSacks } from './story-puzzles';
import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { playDuel } from './duel';
import { expectNoErrors, hotspotCenter as hc, openGame, startNewGame, type Game } from './helpers';
import { WIRES_LEVEL, RETURN_CIRCUIT, solveWires } from '../../src/puzzles/logic/wires';
import type { LevelScene } from '../../src/game/scenes/LevelScene';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';

/** Три тоста Хмурычу: клик по нему, верные ответы из `dialogs.json`, остальные реплики пролистываются. */
async function winToasts(page: Page) {
    const read = (f: string) => JSON.parse(readFileSync(`public/data/${f}`, 'utf8'));
    const texts = read('texts/ru.json') as Record<string, string>;
    const right = (read('dialogs.json').bar_toasts as { choices?: { key: string; correct?: boolean }[] }[])
        .flatMap(l => l.choices?.filter(c => c.correct).map(c => texts[c.key]) ?? []);
    const [x, y] = hc('square_bar', 'hmurych');
    const r = (await page.locator('canvas').boundingBox())!;
    await page.mouse.click(r.x + (x * r.width) / 1920, r.y + (y * r.height) / 1080);
    for (const answer of right) {
        const button = page.locator('.choice', { hasText: answer });
        await expect(async () => {
            if (!await button.count()) await page.locator('[data-test=dialog]').click({ force: true, timeout: 1000 });
            expect(await button.count()).toBe(1);
        }).toPass({ timeout: 60_000, intervals: [150] });
        await button.click();
    }
}

const snowAtShed = (page: Page) => page.evaluate(() => {
    const scene = (window as unknown as { __levelScene: LevelScene }).__levelScene;
    const snow = scene.getSprite('shed_snowdrift');
    return {
        drift: snow?.visible && snow.texture.key === 'prop_shed_snowdrift' && snow.width > 500,
        generator: scene.map.hotspots.some(h => h.id === 'generator' && h.enabledIf && scene.registryState().hasFlag(h.enabledIf)),
        shovel: scene.getSprite('shovel_in_drift')?.visible,
        bulbs: scene.registryState().itemCount('ITEM_BULB'),
    };
});

test('сугроб закрывает генератор и остаётся раскопанным после загрузки', async ({ page }) => {
    const state = new GameStateModel();
    state.levelId = 'FAIR';
    state.screenId = 'backyard';
    state.addItem('ITEM_SHOVEL');
    state.addItem('ITEM_BULB');
    await page.addInitScript(({ key, save }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    }, { key: SAVE_KEY, save: state.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('FAIR', 'backyard');
    expect(await snowAtShed(page)).toEqual({ drift: true, generator: false, shovel: false, bulbs: 1 });

    const yard = panorama(game, 1);
    const [x, y] = hc('fair_backyard', 'shed');
    const screenX = await yard.reach(x);
    await game.drag(await game.slot('ITEM_SHOVEL'), screenX, y);
    await page.waitForFunction(() => {
        const scene = (window as unknown as { __levelScene: LevelScene }).__levelScene;
        const snow = scene.getSprite('shed_snowdrift');
        return snow?.visible && snow.scaleY < 0.95 && scene.getSprite('shed_snow_left')?.visible;
    }, null, { timeout: 20_000 });
    await game.settle();
    const cleared = { drift: false, generator: true, shovel: true, bulbs: 2 };
    expect(await snowAtShed(page)).toEqual(cleared);
    expect(await game.inv()).not.toContain('ITEM_SHOVEL');

    await page.reload();
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('FAIR', 'backyard');
    expect(await snowAtShed(page)).toEqual(cleared);
    expectNoErrors(game.errors);
});

test('панорама двора: от ворот до крючка и трёх гнёзд генератора', async ({ page }) => {
    const state = new GameStateModel();
    state.levelId = 'FAIR';
    state.screenId = 'backyard';
    state.setFlag('HOME_SPITZ_FREED');
    state.setFlag('FAIR_SHED_DUG');
    state.setFlag('FAIR_DRIFT_BULB');
    for (let i = 0; i < 3; i++) state.addItem('ITEM_BULB');
    await page.addInitScript(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)),
        { key: SAVE_KEY, save: state.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('FAIR', 'backyard');
    const yard = panorama(game, 1);
    await yard.click(...hc('fair_backyard', 'hook'));
    expect(await game.inv()).toContain('ITEM_HOOK');
    expect(await yard.drag('ITEM_BULB', ...hc('fair_backyard', 'generator'))).toBe('overlay');
    expect((await game.state())?.flags).toContain('FAIR_BULBS_IN');
    expectNoErrors(game.errors);
});

/** Игровые координаты (1920×1080) → экран. */
async function toScreen(p: Page, x: number, y: number) {
    const r = (await p.locator('canvas').boundingBox())!;
    return { x: r.x + (x * r.width) / 1920, y: r.y + (y * r.height) / 1080 };
}

async function overlayControl(page: Page, name: string) {
    return page.evaluate(target => {
        interface Control {
            name: string;
            text?: string;
            list?: Control[];
            getBounds?: () => { centerX: number; centerY: number };
        }
        const { __levelScene } = window as unknown as {
            __levelScene: { scene: { get(key: string): { children: { list: Control[] } } } };
        };
        const find = (objects: Control[]): Control | undefined => {
            for (const object of objects) {
                if (object.name === target) return object;
                const child = object.list && find(object.list);
                if (child) return child;
            }
        };
        const control = find(__levelScene.scene.get('OverlayScene').children.list);
        const bounds = control?.getBounds?.();
        return bounds ? { x: bounds.centerX, y: bounds.centerY, text: control?.text } : null;
    }, name);
}

/**
 * Панорамы: координаты — мировые (в px всей панорамы), k — множитель (1). Хелпер сам подводит Ксюшу к краю,
 * пока цель не окажется на экране (камера идёт за ней), и кликает/перетаскивает уже в экранных координатах.
 */
function panorama(game: Game, k: number) {
    const scroll = () => game.p.evaluate(() => (window as unknown as { __levelScene: { cameras: { main: { scrollX: number } } } }).__levelScene.cameras.main.scrollX);
    const reach = async (wx: number) => {
        for (let i = 0; i < 12; i++) {
            const sx = wx - (await scroll());
            if (sx >= 12 && sx <= 1908) return sx;
            const edge = sx > 1850 ? 1840 : 80;
            const floorY = await game.p.evaluate(x => {
                type Point = { x: number; y: number };
                const scene = (window as unknown as { __levelScene: {
                    cameras: { main: { scrollX: number } };
                    spitzAt(p: Point): boolean;
                    hotspotAt(p: Point): unknown;
                    nav: { isWalkable(p: Point): boolean };
                } }).__levelScene;
                return [960, 925, 895, 995, 1030].find(y => {
                    const p = { x: x + scene.cameras.main.scrollX, y };
                    return scene.nav.isWalkable(p) && !scene.hotspotAt(p) && !scene.spitzAt(p);
                }) ?? 960;
            }, edge);
            await game.act(() => game.click(edge, floorY));
        }
        throw new Error(`cannot bring world x=${wx} on screen`);
    };
    return {
        reach,
        click: async (x: number, y: number) => { const sx = await reach(x * k); return game.act(() => game.click(sx, y)); },
        /** Берём центр активной области персонажа после прокрутки панорамы. */
        useSprite: async (name: string, item?: string) => {
            const center = () => game.p.evaluate(n => {
                const scene = (window as unknown as { __levelScene: LevelScene }).__levelScene;
                const shape = scene.map.hotspots.find(h => h.id === n)!.shape;
                const x = shape.reduce((sum, p) => sum + p.x, 0) / shape.length;
                const y = shape.reduce((sum, p) => sum + p.y, 0) / shape.length;
                return { worldX: x, x: x - scene.cameras.main.scrollX, y };
            }, name);
            await reach((await center()).worldX);
            const pos = await center();
            return game.act(async () => item ? game.drag(await game.slot(item), pos.x, pos.y) : game.click(pos.x, pos.y));
        },
        drag: async (item: string, x: number, y: number) => { const sx = await reach(x * k); return game.act(async () => game.drag(await game.slot(item), sx, y)); },
    };
}

test('выход из цеха через карту открывается после восстановления', async ({ page }) => {
    const state = new GameStateModel();
    state.levelId = 'FACTORY';
    state.screenId = 'hall';
    for (const flag of ['SQUARE_REACHED', 'TOWER_CABINET_OPEN', 'SLEIGH_MOVED', 'FACTORY_INTRO'] as const) state.setFlag(flag);
    await page.addInitScript(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)),
        { key: SAVE_KEY, save: state.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('FACTORY', 'hall');

    const travelToSquare = async () => {
        await page.locator('[data-test=map-btn]').click();
        await page.locator('[data-test=map-SQUARE]').click();
    };
    await travelToSquare();
    const dialog = page.locator('[data-test=dialog]');
    await expect(dialog.locator('[data-test=dialog-text]')).toHaveText('Я пока не могу уйти, здесь нужна моя помощь');
    await dialog.locator('button.next').click();
    await expect.poll(game.state).toMatchObject({ level: 'FACTORY', screen: 'hall', busy: false });

    await page.evaluate(() => (window as unknown as { __levelScene: LevelScene }).__levelScene.runScript([{ setFlag: 'FACTORY_DONE' }]));
    await travelToSquare();
    await expect.poll(game.state).toMatchObject({ level: 'SQUARE', screen: 'square' });
    expectNoErrors(game.errors);
});

/** P-GEN: клетка (r, c) сетки 6×6; место и увеличение панели берём из экрана. */
async function drawWire(p: Page, cells: [number, number][]) {
    const board = await field<{ x: number; y: number; scale: { x: number } }>(p, 'playfield');
    const at = (r: number, c: number) => toScreen(p, board.x + (c - 2.5) * 100 * board.scale.x, board.y + (r - 2.5) * 100 * board.scale.x);
    const s = await at(...cells[0]);
    await p.mouse.move(s.x, s.y);
    await p.mouse.down();
    for (const cell of cells.slice(1)) { const q = await at(...cell); await p.mouse.move(q.x, q.y, { steps: 4 }); }
    await p.mouse.up();
    await p.waitForTimeout(200);
}

/**
 * Акты 2–3 как игрок: с площади (пролог пройден debug-флагами) через ярмарку и фабрику до задних ворот к вокзалу.
 * Координаты — по картам tools/maps; головоломки решаются мышью.
 */
test('ярмарка и фабрика руками: лампочки, провода, Пряня, мешки, ворота', async ({ page }) => {
    test.setTimeout(1_500_000);
    const game = await openGame(page);
    await startNewGame(game);
    await page.evaluate(() => (window as unknown as { __levelScene: { runScript(s: unknown[]): Promise<void> } }).__levelScene.runScript([
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'TOWER_CABINET_OPEN' },
        { setFlag: 'SQUARE_REACHED' }, { setFlag: 'TOWER_LOUPE_GOT' }, { goto: { level: 'SQUARE' } },
    ]));
    await game.waitLevel('SQUARE');
    const sq = panorama(game, 1), bar = panorama(game, 1), fe = panorama(game, 1), yard = panorama(game, 1), fh = panorama(game, 1);

    // Акт 2: пробка → снеговик → ярмарка.
    await sq.click(...hc('square', 'to_bar'));                                                      // бар: спор посетителей
    await game.waitLevel('SQUARE', 'bar');
    await game.settle();
    await winToasts(page);                                                                          // три тоста → дуэль → пробка
    expect(await game.settle()).toBe('overlay');
    await playDuel(game);
    await game.settle();
    expect(await game.inv()).toContain('ITEM_CORK');
    await bar.click(...hc('square_bar', 'to_square'));
    await game.waitLevel('SQUARE', 'square');
    await sq.drag('ITEM_CORK', ...hc('square', 'snowman'));                                             // нос снеговику → лампочка, лопата
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_BULB', 'ITEM_SHOVEL']));
    await sq.click(...hc('square', 'to_fair'));
    await game.waitLevel('FAIR', 'entrance');
    await fe.click(...hc('fair_entrance', 'to_backyard'));
    await game.waitLevel('FAIR', 'backyard');
    await yard.drag('ITEM_SHOVEL', ...hc('fair_backyard', 'shed'));  // сугроб у сарая → лампочка
    await yard.click(...hc('fair_backyard', 'chest'));                                      // сундук → У2
    await yard.click(...hc('fair_backyard', 'hook'));                                      // крюк
    await yard.click(...hc('fair_backyard', 'lever'));  // осмотр рубильника → У1
    await yard.click(...hc('fair_backyard', 'to_entrance'));
    await game.waitLevel('FAIR', 'entrance');
    await fe.drag('ITEM_HOOK', ...hc('fair_entrance', 'blesk'));                                             // Блеск → лампочка
    await fe.click(...hc('fair_entrance', 'to_backyard'));
    await game.waitLevel('FAIR', 'backyard');
    expect(await yard.drag('ITEM_BULB', ...hc('fair_backyard', 'generator'))).toBe('overlay');   // три лампочки → P-GEN
    await page.waitForTimeout(800);
    for (const circuit of [WIRES_LEVEL, RETURN_CIRCUIT]) {
        const solution = solveWires(circuit)!;
        for (const cells of Object.values(solution)) await drawWire(page, cells.map(x => [x.r, x.c] as [number, number]));
    }
    await game.overlayClosed();
    await game.waitLevel('FAIR', 'entrance');
    const st = await game.state();
    expect(st?.flags).toContain('FAIR_LIT');
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_COCOA', 'ITEM_SLEIGH_KEY']));

    // Акт 3: сани → фабрика.
    await fe.click(...hc('fair_entrance', 'to_square'));
    await game.waitLevel('SQUARE');
    await sq.click(...hc('square', 'to_factory'));                                    // переулок с санями — отдельный экран
    await game.waitLevel('SQUARE', 'sleigh');
    await game.act(async () => game.drag(await game.slot('ITEM_SLEIGH_KEY'), ...hc('square_sleigh', 'sleigh')));                                       // сани отъехали, ключ остался в них
    expect(await game.inv()).not.toContain('ITEM_SLEIGH_KEY');
    await game.act(() => game.click(...hc('square_sleigh', 'to_factory')));
    await enterHall(game);
    await completeFactory(game);

    await fh.click(...hc('factory_hall', 'to_yard'));
    await game.waitLevel('FACTORY', 'yard');
    await game.act(() => game.click(...hc('factory_yard', 'to_alley')));
    await game.waitLevel('SQUARE', 'tree');
    expect((await game.state())?.flags).toContain('FACTORY_PRYANYA_RODE');
    await game.act(() => game.click(...hc('square_tree', 'to_square')));
    await game.waitLevel('SQUARE', 'square');
    // На дороге к вокзалу может стоять тень: первый клик её прогоняет, второй уводит со сцены.
    for (let i = 0; i < 3 && (await game.state())?.level !== 'STATION'; i++) await fh.click(...hc('square', 'to_station'));
    await game.waitLevel('STATION');
    expect((await game.state())?.level).toBe('STATION');
    for (let i = 0; i < 3 && (await game.state())?.level !== 'SQUARE'; i++) await fh.click(...hc('station_platform', 'to_square'));   // и здесь тень
    await game.waitLevel('SQUARE', 'square');
    expect((await game.state())?.level).toBe('SQUARE');
    expectNoErrors(game.errors);
});

test('кладовщик, два заказа и примирение на фабрике', async ({ page }) => {
    test.setTimeout(1_500_000);
    const game = await openGame(page);
    await startNewGame(game);
    await page.evaluate(() => (window as unknown as { __levelScene: LevelScene }).__levelScene.runScript([
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' },
        { setFlag: 'HOME_LEFT' }, { setFlag: 'SQUARE_REACHED' }, { setFlag: 'FAIR_LIT' }, { setFlag: 'SLEIGH_MOVED' },
        { setFlag: 'TOWER_LOUPE_GOT' }, { giveItem: 'ITEM_COCOA' },
        { goto: { level: 'FAIR' } },
    ]));
    const map = panorama(game, 1);
    await game.waitLevel('FAIR', 'entrance');
    await map.click(...hc('fair_entrance', 'to_square'));
    await game.waitLevel('SQUARE', 'square');
    await map.click(...hc('square', 'to_factory'));
    await enterHall(game);
    await completeFactory(game);
    expectNoErrors(game.errors);
});

/** Первый приход: крик из арки, и Ксюша сама идёт со двора в цех. */
async function enterHall(game: Game) {
    await game.waitLevel('FACTORY', 'hall');
}

/** Три вещи с прошлогоднего вечера: колпак в цехе, руль на складе, звёздочка во дворе. */
async function rememberPromise(game: Game) {
    const hall = panorama(game, 1);
    await hall.click(...hc('factory_hall', 'gift_hat'));
    await hall.useSprite('pryanya', 'ITEM_GIFT_HAT');
    await hall.click(...hc('factory_hall', 'to_storage'));
    await game.waitLevel('FACTORY', 'storage');
    await game.act(() => game.click(...hc('factory_storage', 'gift_wheel')));
    await game.act(() => game.click(...hc('factory_storage', 'to_hall')));
    await game.waitLevel('FACTORY', 'hall');
    await hall.useSprite('pryanya', 'ITEM_GIFT_WHEEL');
    await hall.click(...hc('factory_hall', 'to_yard'));
    await game.waitLevel('FACTORY', 'yard');
    await game.act(() => game.click(...hc('factory_yard', 'gift_star')));
    await game.act(() => game.click(...hc('factory_yard', 'to_hall')));
    await game.waitLevel('FACTORY', 'hall');
    await hall.useSprite('pryanya', 'ITEM_GIFT_STAR');
    expect((await game.state())?.flags).toEqual(expect.arrayContaining(['FACTORY_MEM_HAT', 'FACTORY_MEM_WHEEL', 'FACTORY_MEM_STAR']));
}

/** За ключом от саней: цех → двор → переулок и обратно. */
async function fetchSleighKey(game: Game) {
    const hall = panorama(game, 1);
    await hall.click(...hc('factory_hall', 'to_yard'));
    await game.waitLevel('FACTORY', 'yard');
    await game.act(() => game.click(...hc('factory_yard', 'to_alley')));
    await game.waitLevel('SQUARE', 'sleigh');
    await game.act(() => game.click(...hc('square_sleigh', 'to_square')));   // в город пока нельзя
    expect(await game.state()).toMatchObject({ level: 'SQUARE', screen: 'sleigh' });
    await game.act(() => game.click(...hc('square_sleigh', 'sleigh_parked')));
    expect(await game.inv()).toContain('ITEM_SLEIGH_KEY');
    await game.act(() => game.click(...hc('square_sleigh', 'to_factory')));
    await game.waitLevel('FACTORY', 'yard');
    await game.act(() => game.click(...hc('factory_yard', 'to_hall')));
    await game.waitLevel('FACTORY', 'hall');
}

async function completeFactory(game: Game) {
    const page = game.p;
    const fh = panorama(game, 1);
    // Правая сторона Мармеладыча остаётся видна, когда Кондитер проходит перед ним.
    await fh.drag('ITEM_COCOA', 1210, 590);
    expect(await game.inv()).toContain('ITEM_STORAGE_KEY');
    await fh.click(...hc('factory_hall', 'to_storage'));                                                          // склад (ключ)
    await game.waitLevel('FACTORY', 'storage');
    await game.act(() => game.click(...hc('factory_storage', 'paws')));                                       // следы → У3
    expect(await game.act(() => game.click(...hc('factory_storage', 'sacks')))).toBe('overlay');              // мешки → P-SACKS
    await page.waitForTimeout(800);
    const press = async (name: string) => {
        const control = await overlayControl(page, name);
        if (!control) throw new Error(`Missing factory control ${name}`);
        await game.click(control.x, control.y);
    };
    await playSacks(game);
    expect((await game.state())?.flags).not.toContain('FACTORY_DONE');
    await game.act(() => game.click(...hc('factory_storage', 'to_hall')));
    await game.waitLevel('FACTORY', 'hall');
    expect(await fh.useSprite('konditer')).toBe('overlay');
    await game.overlay();
    const trayReady = (phase: string) => expect.poll(async () => await field<boolean>(page, 'moving') ? '' : (await field<{ phase: string }>(page, 'batch')).phase).toBe(phase);
    await press('bake-dispatch');
    expect((await overlayControl(page, 'bake-feedback'))?.text).toContain('Тесто сырое');
    for (const [index, shape] of ['star', 'tree', 'bell'].entries()) {
        await press(`bake-shape-${shape}`);
        await press(`bake-slot-${index}`);
    }
    await press('bake-oven');
    await trayReady('baked');
    await press('bake-slot-0');
    await press('bake-glazer');
    expect((await overlayControl(page, 'bake-feedback'))?.text).toContain('Заслонки выставлены не по заказу');
    await press('bake-slot-2');
    await press('bake-glazer');
    await trayReady('glazed');
    await press('bake-dispatch');
    await trayReady('raw');
    for (const [index, shape] of ['bell', 'star', 'tree'].entries()) {
        await press(`bake-shape-${shape}`);
        await press(`bake-slot-${index}`);
    }
    await press('bake-oven');
    await trayReady('baked');
    await press('bake-slot-1');
    await press('bake-slot-2');
    await press('bake-glazer');
    await trayReady('glazed');
    await press('bake-dispatch');
    await game.overlayClosed();
    expect(await fh.click(...hc('factory_hall', 'conveyor'))).toBe('overlay');
    await playHide(game);
    await fh.useSprite('pryanya');
    expect((await game.state())?.flags).toContain('FACTORY_PRYANYA_HEARD');
    await rememberPromise(game);
    await fetchSleighKey(game);
    // Кондитер ходит от печи к столу; на медленной машине он успевает уйти, пока ключ тащат, — целимся заново.
    for (let i = 0; i < 10 && !(await game.inv()).includes('ITEM_VALVE'); i++) await fh.useSprite('konditer', 'ITEM_SLEIGH_KEY');
    expect(await game.inv()).toContain('ITEM_VALVE');
    await fh.drag('ITEM_VALVE', ...hc('factory_hall', 'vat'));
    await fh.click(...hc('factory_hall', 'konditer_calm'));
    const st = await game.state();
    expect(st?.flags).toContain('FACTORY_DONE');
    expect(await game.inv()).toContain('ITEM_TRAIN_TICKET');
}
