import { expect, test, type Page } from '@playwright/test';
import { solve as solveFifteen } from '../../src/puzzles/logic/fifteen';
import { solveWires, type WiresLevel } from '../../src/puzzles/logic/wires';
import { CELL } from '../../src/puzzles/screens/wirePanel';

/**
 * Мини-игры после прохождения (главное меню → «Мини-игры»): каждая бесконечная, после решения не закрывается,
 * а даёт следующий заказ / панель / раунд / расклад; счёт попадает в `onye-arcade-v1`.
 * Сцена берётся через debug-хэндл `window.__game` (в меню LevelScene нет).
 */

const COMPLETED_SAVE = {
    version: 3, levelId: 'HOME', screenId: null, flags: { GAME_COMPLETED: true }, inventory: [], parts: [], clues: [],
    notes: [], spitzName: 1, talksSeen: [], completed: true, savedAt: '2026-12-14T00:00:00.000Z',
};

type Screen = Record<string, unknown>;

async function screen<T>(p: Page, read: (s: Screen) => T): Promise<T> {
    return p.evaluate(`(${read.toString()})(window.__game.scene.getScene('OverlayScene').data_.screen)`) as Promise<T>;
}

/** Клик по объекту оверлея по его имени (центр его границ в координатах 1920×1080). */
async function clickNamed(p: Page, name: string): Promise<void> {
    const point = await p.evaluate(n => {
        const scene = (window as unknown as { __game: any }).__game.scene.getScene('OverlayScene');   // eslint-disable-line @typescript-eslint/no-explicit-any
        const find = (list: any[]): any => {   // eslint-disable-line @typescript-eslint/no-explicit-any
            for (const o of list) {
                if (o.name === n) return o;
                const inner = o.list && find(o.list);
                if (inner) return inner;
            }
            return null;
        };
        const o = find(scene.children.list);
        if (!o) return null;
        const b = o.getBounds();
        return { x: b.centerX, y: b.centerY };
    }, name);
    expect(point, `объект ${name}`).not.toBeNull();
    const r = (await p.locator('canvas').boundingBox())!;
    await p.mouse.click(r.x + point!.x * r.width / 1920, r.y + point!.y * r.height / 1080);
}

async function gamePoint(p: Page, x: number, y: number) {
    const r = (await p.locator('canvas').boundingBox())!;
    return { x: r.x + x * r.width / 1920, y: r.y + y * r.height / 1080 };
}

async function openArcade(p: Page, key: string): Promise<void> {
    await p.click(`[data-test=arcade-${key}]`, { force: true });
    await p.waitForFunction(() => (window as unknown as { __game: any }).__game.scene.isActive('OverlayScene'));   // eslint-disable-line @typescript-eslint/no-explicit-any
    await p.waitForTimeout(400);
    const missing = await screen(p, s => {
        const { bg, art, scene } = s as unknown as import('../../src/game/scenes/OverlayScene').OverlayScreen;
        const keys = [bg, ...art, 'ui_btn_round', 'ui_icon_close', 'ui_btn_red', 'ui_btn_gold'];
        return keys.filter(k => k && !scene.textures.exists(k));
    });
    expect(missing, `Текстуры мини-игры ${key}`).toEqual([]);
}

async function closeArcade(p: Page): Promise<void> {
    await p.keyboard.press('Escape');
    await p.waitForSelector('[data-test=arcade-menu]');
}

const progress = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem('onye-arcade-v1') ?? '{}'));

test('мини-игры после прохождения: фабрика, генератор, прятки и пятнашки бесконечны и считают счёт', async ({ page: p }) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.addInitScript(save => {
        if (!sessionStorage.getItem('arcade-e2e')) {
            sessionStorage.setItem('arcade-e2e', '1');
            localStorage.clear();
            localStorage.setItem('onye-save-v1', JSON.stringify(save));
        }
    }, COMPLETED_SAVE);
    await p.goto('?debug=1');
    await p.click('[data-test=menu-arcade]', { force: true, timeout: 60_000 });
    for (const key of ['frost', 'gallery', 'bake', 'wires', 'hide', 'lock15']) await expect(p.locator(`[data-test=arcade-${key}]`)).toBeVisible();

    // Фабрика: два заказа подряд, окно остаётся открытым, номер заказа растёт.
    await openArcade(p, 'bake');
    for (let n = 1; n <= 2; n++) {
        await expect.poll(() => screen(p, s => (s.root as { list: { name: string; text?: string }[] }).list.find(o => o.name === 'bake-title')?.text)).toContain(`заказ ${n}`);
        const order = await screen(p, s => s.arcadeOrder as { shapes: string[]; plain: string | null });
        for (const [i, shape] of order.shapes.entries()) {
            await clickNamed(p, `bake-shape-${shape}`);
            await clickNamed(p, `bake-slot-${i}`);
        }
        await clickNamed(p, 'bake-oven');
        await expect.poll(() => screen(p, s => (s.batch as { phase: string }).phase)).toBe('baked');
        await p.waitForTimeout(300);
        for (const [i, shape] of order.shapes.entries()) if (shape !== order.plain) await clickNamed(p, `bake-slot-${i}`);
        await clickNamed(p, 'bake-glazer');
        await expect.poll(() => screen(p, s => (s.batch as { phase: string }).phase)).toBe('glazed');
        await p.waitForTimeout(300);
        await clickNamed(p, 'bake-dispatch');
        await expect.poll(() => progress(p).then(v => v.bake)).toBe(n);
    }
    if (process.env.SHOTS_DIR) await p.screenshot({ path: `${process.env.SHOTS_DIR}/arcade-bake.png` });
    await closeArcade(p);
    await expect(p.locator('[data-test=arcade-bake-stat]')).toHaveText('Испечено заказов: 2');

    // Генератор: протянуть провода по решению; после панели — новая панель.
    await openArcade(p, 'wires');
    const level = await screen(p, s => (s.state as { level: WiresLevel }).level);
    const solution = solveWires(level)!;
    const board = await screen(p, s => { const { x, y, scale } = s.playfield as { x: number; y: number; scale: number }; return { x, y, scale }; });
    const cell = (r: number, c: number) => gamePoint(p, board.x + (c - 2.5) * CELL * board.scale, board.y + (r - 2.5) * CELL * board.scale);
    for (const pair of level.pairs) {
        const path = solution[pair.color];
        const start = await cell(path[0].r, path[0].c);
        await p.mouse.move(start.x, start.y);
        await p.mouse.down();
        for (const step of path.slice(1)) {
            const to = await cell(step.r, step.c);
            await p.mouse.move(to.x, to.y, { steps: 3 });
        }
        await p.mouse.up();
    }
    await expect.poll(() => progress(p).then(v => v.wires)).toBe(1);
    await expect.poll(() => screen(p, s => (s.container as { list: { name: string; text?: string }[] }).list.find(o => o.name === 'wires-step')?.text)).toBe('Панель 2');
    await closeArcade(p);

    // Прятки: найти Пряню по приметам два раза — раунды идут дальше, окно не закрывается.
    await openArcade(p, 'hide');
    for (let n = 1; n <= 2; n++) {
        await expect.poll(() => screen(p, s => s.busy as boolean), { timeout: 10_000 }).toBe(false);
        const hider = await screen(p, s => (s.round as { hider: number }).hider);
        await clickNamed(p, `hide-${hider}`);
        await expect.poll(() => progress(p).then(v => v.hide)).toBe(n);
    }
    expect((await progress(p)).hideBest).toBeGreaterThan(0);
    if (process.env.SHOTS_DIR) await p.screenshot({ path: `${process.env.SHOTS_DIR}/arcade-hide.png` });
    expect(await screen(p, s => (s.state as { solved: boolean }).solved)).toBe(false);
    await closeArcade(p);

    // Пятнашки: собрать по решателю — рекорд сохранён, есть кнопка нового расклада.
    await openArcade(p, 'lock15');
    const layout = await screen(p, s => s.board as number[]);
    const moves = solveFifteen(layout)!;
    expect(moves).not.toBeNull();
    let current = [...layout];
    for (const index of moves) {
        await clickNamed(p, `lock-tile-${current[index]}`);
        const empty = current.indexOf(0);
        current[empty] = current[index];
        current[index] = 0;
        await p.waitForTimeout(30);
    }
    await expect.poll(() => progress(p).then(v => v.fifteenBest)).toBe(moves.length);
    await clickNamed(p, 'lock-again');
    await expect.poll(() => screen(p, s => s.moves as number)).toBe(0);
    if (process.env.SHOTS_DIR) await p.screenshot({ path: `${process.env.SHOTS_DIR}/arcade-lock15.png` });
    await closeArcade(p);
    await expect(p.locator('[data-test=arcade-lock15-stat]')).toContainText(String(moves.length));

    for (const key of ['frost', 'gallery']) {
        await openArcade(p, key);
        await closeArcade(p);
    }
    expect(errors).toEqual([]);
});
