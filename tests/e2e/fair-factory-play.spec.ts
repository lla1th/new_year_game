import { test, expect, type Page } from '@playwright/test';
import { expectNoErrors, openGame, startNewGame } from './helpers';

/** Игровые координаты (1920×1080) → экран. */
async function toScreen(p: Page, x: number, y: number) {
    const r = (await p.locator('canvas').boundingBox())!;
    return { x: r.x + (x * r.width) / 1920, y: r.y + (y * r.height) / 1080 };
}

/** P-GEN: клетка (r, c) сетки 5×5 по 120 px, панель по центру (960, 500). */
async function drawWire(p: Page, cells: [number, number][]) {
    const at = (r: number, c: number) => toScreen(p, 720 + c * 120, 260 + r * 120);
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

    // Акт 2: пробка → снеговик → ярмарка.
    await game.act(() => game.click(1850, 1000));                                     // скамейка → пробка
    await game.act(async () => game.drag(await game.slot('ITEM_CORK'), 420, 690));     // нос снеговику → лампочка, лопата
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_BULB', 'ITEM_SHOVEL']));
    await game.act(() => game.click(1880, 810));
    await game.waitLevel('FAIR', 'entrance');
    await game.act(() => game.click(1750, 520));
    await game.waitLevel('FAIR', 'backyard');
    await game.act(async () => game.drag(await game.slot('ITEM_SHOVEL'), 300, 350));  // сугроб у сарая → лампочка
    await game.act(() => game.click(1020, 630));                                      // сундук → У2
    await game.act(() => game.click(1205, 520));                                      // крюк
    await game.act(async () => game.drag(await game.slot('ITEM_LOUPE'), 620, 540));  // лупа на рубильник → У1
    await game.act(() => game.click(1840, 850));
    await game.waitLevel('FAIR', 'entrance');
    await game.act(async () => game.drag(await game.slot('ITEM_HOOK'), 820, 720));    // Блеск → лампочка
    await game.act(() => game.click(1750, 520));
    await game.waitLevel('FAIR', 'backyard');
    expect(await game.act(async () => game.drag(await game.slot('ITEM_BULB'), 430, 660))).toBe('overlay');   // три лампочки → P-GEN
    await page.waitForTimeout(800);
    await drawWire(page, [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [1, 4]]);
    await drawWire(page, [[1, 0], [1, 1], [2, 1], [3, 1], [3, 2], [3, 3]]);
    await drawWire(page, [[2, 0], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [2, 3]]);
    await game.overlayClosed();
    await game.waitLevel('FAIR', 'entrance');
    let st = await game.state();
    expect(st?.flags).toContain('FAIR_LIT');
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_COCOA', 'ITEM_SLEIGH_KEY']));

    // Акт 3: сани → фабрика.
    await game.act(() => game.click(210, 910));
    await game.waitLevel('SQUARE');
    await game.act(async () => game.drag(await game.slot('ITEM_SLEIGH_KEY'), 665, 615));   // сани отъехали, ключ остался
    expect(await game.inv()).toContain('ITEM_SLEIGH_KEY');
    await game.act(() => game.click(665, 615));
    await game.waitLevel('FACTORY', 'hall');
    await game.act(() => game.click(1480, 720));                                      // Пряня бастует
    await game.act(async () => game.drag(await game.slot('ITEM_SLEIGH_KEY'), 645, 680));   // ключ саней Кондитеру → мир
    expect(await game.inv()).toEqual(expect.arrayContaining(['ITEM_VALVE', 'ITEM_STORAGE_KEY']));
    await game.act(async () => game.drag(await game.slot('ITEM_VALVE'), 1260, 330));  // вентиль на бак
    await game.act(() => game.click(55, 850));                                        // склад (ключ)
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

    await game.act(() => game.click(1820, 590));                                      // задние ворота → вокзал
    await game.waitLevel('STATION');
    expect((await game.state())?.level).toBe('STATION');
    expectNoErrors(game.errors);
});
