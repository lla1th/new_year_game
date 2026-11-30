import { test, expect, type Page } from '@playwright/test';
import { expectNoErrors, openGame, startNewGame, type Game } from './helpers';
import { WIRES_LEVEL, solveWires } from '../../src/puzzles/logic/wires';

/** Игровые координаты (1920×1080) → экран. */
async function toScreen(p: Page, x: number, y: number) {
    const r = (await p.locator('canvas').boundingBox())!;
    return { x: r.x + (x * r.width) / 1920, y: r.y + (y * r.height) / 1080 };
}

/**
 * Панорамы: координаты карт заданы в «старых» 1920 px, мир растянут в k раз. Хелпер сам подводит Ксюшу к краю,
 * пока цель не окажется на экране (камера идёт за ней), и кликает/перетаскивает уже в экранных координатах.
 */
function panorama(game: Game, k: number) {
    const scroll = () => game.p.evaluate(() => (window as unknown as { __levelScene: { cameras: { main: { scrollX: number } } } }).__levelScene.cameras.main.scrollX);
    const reach = async (wx: number) => {
        for (let i = 0; i < 12; i++) {
            const sx = wx - (await scroll());
            if (sx >= 70 && sx <= 1850) return sx;
            await game.act(() => game.click(sx > 1850 ? 1840 : 80, 960));   // идём к краю экрана — камера уезжает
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
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'NOTEBOOK_GOT' },
        { setFlag: 'SQUARE_REACHED' }, { giveItem: 'ITEM_LOUPE' }, { goto: { level: 'SQUARE' } },
    ]));
    await game.waitLevel('SQUARE');
    const sq = panorama(game, 2), fe = panorama(game, 1.5), fh = panorama(game, 1.5);

    // Акт 2: пробка → снеговик → ярмарка.
    await sq.click(1850, 1000);                                                       // скамейка → пробка
    await sq.drag('ITEM_CORK', 420, 690);                                             // нос снеговику → лампочка, лопата
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_BULB', 'ITEM_SHOVEL']));
    await sq.click(1880, 810);
    await game.waitLevel('FAIR', 'entrance');
    await fe.click(1750, 520);
    await game.waitLevel('FAIR', 'backyard');
    await game.act(async () => game.drag(await game.slot('ITEM_SHOVEL'), 300, 350));  // сугроб у сарая → лампочка
    await game.act(() => game.click(1020, 630));                                      // сундук → У2
    await game.act(() => game.click(1205, 520));                                      // крюк
    await game.act(async () => game.drag(await game.slot('ITEM_LOUPE'), 620, 540));  // лупа на рубильник → У1
    await game.act(() => game.click(1840, 850));
    await game.waitLevel('FAIR', 'entrance');
    await fe.drag('ITEM_HOOK', 820, 720);                                             // Блеск → лампочка
    await fe.click(1750, 520);
    await game.waitLevel('FAIR', 'backyard');
    expect(await game.act(async () => game.drag(await game.slot('ITEM_BULB'), 430, 660))).toBe('overlay');   // три лампочки → P-GEN
    await page.waitForTimeout(800);
    const solution = solveWires(WIRES_LEVEL)!;
    for (const cells of Object.values(solution)) await drawWire(page, cells.map(x => [x.r, x.c] as [number, number]));
    await game.overlayClosed();
    await game.waitLevel('FAIR', 'entrance');
    let st = await game.state();
    expect(st?.flags).toContain('FAIR_LIT');
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_COCOA', 'ITEM_SLEIGH_KEY']));

    // Акт 3: сани → фабрика.
    await fe.click(210, 910);
    await game.waitLevel('SQUARE');
    await sq.drag('ITEM_SLEIGH_KEY', 665, 615);                                       // сани отъехали, ключ остался
    expect(await game.inv()).toContain('ITEM_SLEIGH_KEY');
    await sq.click(665, 615);
    await game.waitLevel('FACTORY', 'hall');
    await fh.click(1480, 720);                                                        // Пряня бастует
    await fh.dragToSprite('ITEM_SLEIGH_KEY', 'konditer');                             // ключ саней Кондитеру → мир (он ходит)
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_VALVE', 'ITEM_STORAGE_KEY']));
    await fh.drag('ITEM_VALVE', 1260, 330);                                           // вентиль на бак
    await fh.click(55, 850);                                                          // склад (ключ)
    await game.waitLevel('FACTORY', 'storage');
    await game.act(() => game.click(950, 750));                                       // следы → У3
    expect(await game.act(() => game.click(1690, 955))).toBe('overlay');              // мешки → P-SACKS
    await page.waitForTimeout(800);
    const btn = async (x: number, y: number) => { const q = await toScreen(page, 960 + x, 500 + y); await page.mouse.click(q.x, q.y); await page.waitForTimeout(250); };
    await btn(360, 150);                                                            // шпиц пробует «САХАР+СОЛЬ»
    await game.settle().catch(() => {});
    for (const x of [-360, 0, 360]) await btn(x, 240);                   // каждая табличка → следующая
    await btn(0, 340);                                                                 // «Готово»
    await game.overlayClosed();
    await game.waitLevel('FACTORY', 'hall');
    st = await game.state();
    expect(st?.flags).toContain('FACTORY_DONE');

    await fh.click(1820, 590);                                                        // задние ворота → вокзал
    await game.waitLevel('STATION');
    expect((await game.state())?.level).toBe('STATION');
    expectNoErrors(game.errors);
});
