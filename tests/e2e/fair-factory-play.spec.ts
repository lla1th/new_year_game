import { test, expect, type Page } from '@playwright/test';
import { expectNoErrors, hotspotCenter as hc, openGame, startNewGame, type Game } from './helpers';
import { WIRES_LEVEL, solveWires } from '../../src/puzzles/logic/wires';

/** Игровые координаты (1920×1080) → экран. */
async function toScreen(p: Page, x: number, y: number) {
    const r = (await p.locator('canvas').boundingBox())!;
    return { x: r.x + (x * r.width) / 1920, y: r.y + (y * r.height) / 1080 };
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
    const btn = async (x: number, y: number) => { const q = await toScreen(page, 960 + x, 500 + y); await page.mouse.click(q.x, q.y); await page.waitForTimeout(250); };
    await btn(360, 150);                                                            // шпиц пробует «САХАР+СОЛЬ»
    await game.settle().catch(() => {});
    for (const x of [-360, 0, 360]) await btn(x, 240);                   // каждая табличка → следующая
    await btn(0, 340);                                                                 // «Готово»
    await game.overlayClosed();
    expect((await game.state())?.flags).not.toContain('FACTORY_DONE');
    await game.act(() => game.click(...hc('factory_storage', 'to_hall')));
    await game.waitLevel('FACTORY', 'hall');
    expect(await fh.click(...hc('factory_hall', 'konditer_calm'))).toBe('overlay');
    await game.overlay();
    await btn(260, 119);  // ошибочная форма оставляет противень пустым
    await btn(0, 119);    // звезда
    await btn(260, 119);  // ёлка
    await btn(-260, 119); // колокольчик
    await btn(230, 270);  // глазурь
    await game.overlayClosed();
    st = await game.state();
    expect(st?.flags).toContain('FACTORY_DONE');

    await fh.click(...hc('factory_hall', 'to_square'));
    await game.waitLevel('SQUARE', 'sleigh');
    expect((await game.state())?.flags).toContain('FACTORY_PRYANYA_RODE');
    await game.act(() => game.click(...hc('square_sleigh', 'to_square')));
    await game.waitLevel('SQUARE', 'square');
    await fh.click(...hc('square', 'to_station'));
    await game.waitLevel('STATION');
    expect((await game.state())?.level).toBe('STATION');
    await fh.click(...hc('station_platform', 'to_square'));
    await game.waitLevel('SQUARE', 'square');
    expect((await game.state())?.level).toBe('SQUARE');
    expectNoErrors(game.errors);
});
