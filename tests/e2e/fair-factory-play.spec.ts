import { test, expect, type Page } from '@playwright/test';
import { expectNoErrors, hotspotCenter as hc, openGame, startNewGame, type Game } from './helpers';
import { WIRES_LEVEL, solveWires } from '../../src/puzzles/logic/wires';
import type { LevelScene } from '../../src/game/scenes/LevelScene';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';

const snowAtShed = (page: Page) => page.evaluate(() => {
    const scene = (window as unknown as { __levelScene: LevelScene }).__levelScene;
    const snow = scene.getSprite('shed_snowdrift');
    return {
        drift: snow?.visible && snow.texture.key === 'prop_shed_snowdrift' && snow.width > 500,
        generator: scene.getSprite('generator')?.visible,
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

    await game.drag(await game.slot('ITEM_SHOVEL'), ...hc('fair_backyard', 'shed'));
    await page.waitForFunction(() => {
        const scene = (window as unknown as { __levelScene: LevelScene }).__levelScene;
        const snow = scene.getSprite('shed_snowdrift');
        return snow?.visible && snow.scaleY < 0.9 && scene.getSprite('generator')?.visible;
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
        click: async (x: number, y: number) => { const sx = await reach(x * k); return game.act(() => game.click(sx, y)); },
        /** Перетаскивание на ходячего жителя: берём его текущую позицию в мире. */
        dragToSprite: async (item: string, name: string) => {
            await reach((await game.p.evaluate(n => (window as unknown as { __levelScene: { getSprite(n: string): { x: number } } }).__levelScene.getSprite(n).x, name)));
            const pos = await game.p.evaluate(n => { const sc = (window as unknown as { __levelScene: { getSprite(n: string): { x: number; y: number; displayHeight: number }; cameras: { main: { scrollX: number } } } }).__levelScene; const s = sc.getSprite(n); return { x: s.x - sc.cameras.main.scrollX, y: s.y - s.displayHeight / 2 }; }, name);
            return game.act(async () => game.drag(await game.slot(item), pos.x, pos.y));
        },
        drag: async (item: string, x: number, y: number) => { const sx = await reach(x * k); return game.act(async () => game.drag(await game.slot(item), sx, y)); },
    };
}

/** P-GEN: клетка (r, c) сетки 6×6 по 100 px, панель по центру (960, 500). */
async function drawWire(p: Page, cells: [number, number][]) {
    const at = (r: number, c: number) => toScreen(p, 710 + c * 100, 250 + r * 100);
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
    test.setTimeout(600_000);
    const game = await openGame(page);
    await startNewGame(game);
    await page.evaluate(() => (window as unknown as { __levelScene: { runScript(s: unknown[]): Promise<void> } }).__levelScene.runScript([
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'TOWER_CABINET_OPEN' },
        { setFlag: 'SQUARE_REACHED' }, { giveItem: 'ITEM_LOUPE' }, { goto: { level: 'SQUARE' } },
    ]));
    await game.waitLevel('SQUARE');
    const sq = panorama(game, 1), fe = panorama(game, 1), fh = panorama(game, 1);

    // Акт 2: пробка → снеговик → ярмарка.
    await sq.click(...hc('square', 'bench'));                                                       // скамейка → пробка
    await sq.drag('ITEM_CORK', ...hc('square', 'snowman'));                                             // нос снеговику → лампочка, лопата
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_BULB', 'ITEM_SHOVEL']));
    await sq.click(...hc('square', 'to_fair'));
    await game.waitLevel('FAIR', 'entrance');
    await fe.click(...hc('fair_entrance', 'to_backyard'));
    await game.waitLevel('FAIR', 'backyard');
    await game.act(async () => game.drag(await game.slot('ITEM_SHOVEL'), ...hc('fair_backyard', 'shed')));  // сугроб у сарая → лампочка
    await game.act(() => game.click(...hc('fair_backyard', 'chest')));                                      // сундук → У2
    await game.act(() => game.click(...hc('fair_backyard', 'hook')));                                      // крюк
    await game.act(async () => game.drag(await game.slot('ITEM_LOUPE'), ...hc('fair_backyard', 'lever')));  // лупа на рубильник → У1
    await game.act(() => game.click(...hc('fair_backyard', 'to_entrance')));
    await game.waitLevel('FAIR', 'entrance');
    await fe.drag('ITEM_HOOK', ...hc('fair_entrance', 'blesk'));                                             // Блеск → лампочка
    await fe.click(...hc('fair_entrance', 'to_backyard'));
    await game.waitLevel('FAIR', 'backyard');
    expect(await game.act(async () => game.drag(await game.slot('ITEM_BULB'), ...hc('fair_backyard', 'generator')))).toBe('overlay');   // три лампочки → P-GEN
    await page.waitForTimeout(800);
    const solution = solveWires(WIRES_LEVEL)!;
    for (const cells of Object.values(solution)) await drawWire(page, cells.map(x => [x.r, x.c] as [number, number]));
    await game.overlayClosed();
    await game.waitLevel('FAIR', 'entrance');
    let st = await game.state();
    expect(st?.flags).toContain('FAIR_LIT');
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_COCOA', 'ITEM_SLEIGH_KEY']));

    // Акт 3: сани → фабрика.
    await fe.click(...hc('fair_entrance', 'to_square'));
    await game.waitLevel('SQUARE');
    await sq.click(...hc('square', 'to_factory'));                                    // переулок с санями — отдельный экран
    await game.waitLevel('SQUARE', 'sleigh');
    await game.act(async () => game.drag(await game.slot('ITEM_SLEIGH_KEY'), ...hc('square_sleigh', 'sleigh')));                                       // сани отъехали, ключ остался
    expect(await game.inv()).toContain('ITEM_SLEIGH_KEY');
    await game.act(() => game.click(...hc('square_sleigh', 'to_factory')));
    await game.waitLevel('FACTORY', 'hall');
    await fh.click(...hc('factory_hall', 'pryanya'));                                                        // Пряня бастует
    await fh.dragToSprite('ITEM_SLEIGH_KEY', 'konditer');                             // ключ саней Кондитеру → мир (он ходит)
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_VALVE', 'ITEM_STORAGE_KEY']));
    await fh.drag('ITEM_VALVE', ...hc('factory_hall', 'vat'));                                           // вентиль на бак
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
    await press('sacks-scoop-mix');
    await expect.poll(async () => (await overlayControl(page, 'sacks-status'))?.text).toContain('Проба в ложке');
    await press('sacks-heat');
    const sample = async () => (await overlayControl(page, 'sacks-result'))?.text;
    await expect.poll(sample).toMatch(/Янтарная капля|Белый кристалл/);
    const labels = await sample() === 'Янтарная капля'
        ? [['salt', 'sugar'], ['mix', 'salt'], ['sugar', 'mix']]
        : [['mix', 'sugar'], ['sugar', 'salt'], ['salt', 'mix']];
    for (const [card, sack] of labels) {
        await press(`sacks-card-${card}`);
        await press(`sacks-slot-${sack}`);
    }
    await press('sacks-done');
    await game.overlayClosed();
    expect((await game.state())?.flags).not.toContain('FACTORY_DONE');
    await game.act(() => game.click(...hc('factory_storage', 'to_hall')));
    await game.waitLevel('FACTORY', 'hall');
    expect(await fh.click(...hc('factory_hall', 'konditer_calm'))).toBe('overlay');
    await game.overlay();
    await press('bake-dispatch');
    expect((await overlayControl(page, 'bake-feedback'))?.text).toContain('Тесто сырое');
    for (const [index, shape] of ['star', 'tree', 'bell'].entries()) {
        await press(`bake-shape-${shape}`);
        await press(`bake-slot-${index}`);
    }
    await press('bake-oven');
    await expect.poll(async () => (await overlayControl(page, 'bake-tray'))?.x).toBe(830);
    await press('bake-slot-0');
    await press('bake-glazer');
    expect((await overlayControl(page, 'bake-feedback'))?.text).toContain('Заслонки выставлены не по заказу');
    await press('bake-slot-2');
    await press('bake-glazer');
    await expect.poll(async () => (await overlayControl(page, 'bake-tray'))?.x).toBe(1090);
    await press('bake-dispatch');
    await game.overlayClosed();
    st = await game.state();
    expect(st?.flags).toContain('FACTORY_DONE');
    expect(await game.inv()).toContain('ITEM_TRAIN_TICKET');

    await fh.click(...hc('factory_hall', 'to_square'));
    await game.waitLevel('SQUARE', 'tree');
    expect((await game.state())?.flags).toContain('FACTORY_PRYANYA_RODE');
    await game.act(() => game.click(...hc('square_tree', 'to_square')));
    await game.waitLevel('SQUARE', 'square');
    await fh.click(...hc('square', 'to_station'));
    await game.waitLevel('STATION');
    expect((await game.state())?.level).toBe('STATION');
    await fh.click(...hc('station_platform', 'to_square'));
    await game.waitLevel('SQUARE', 'square');
    expect((await game.state())?.level).toBe('SQUARE');
    expectNoErrors(game.errors);
});
