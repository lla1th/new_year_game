import { test, expect } from '@playwright/test';
import { expectNoErrors, hotspotCenter, openGame, startNewGame } from './helpers';

/** Пролог как игрок: клики и перетаскивание предметов, без debug-флагов. Координаты — по картам tools/maps. */
test('пролог руками: блокнот, колбаса, имя, Часовня, площадь', async ({ page }) => {
    test.setTimeout(300_000);
    const game = await openGame(page);
    await startNewGame(game);

    await expect(page.locator('[data-test=notebook-btn]')).toHaveCount(0);
    await game.act(() => game.click(...hotspotCenter('home_apartment', 'table')));   // стол → блокнот
    await expect(page.locator('[data-test=notebook-btn]')).toBeVisible();
    expect(await game.inv()).not.toContain('ITEM_TANGERINE');
    await game.act(() => game.click(...hotspotCenter('home_apartment', 'fridge')));   // холодильник → колбаса
    await game.act(async () => game.drag(await game.slot('ITEM_SAUSAGE'), 410, 850));     // шпиц вылез, имя
    expect((await game.state())?.flags).toContain('HOME_SPITZ_FREED');

    await game.act(() => game.click(...hotspotCenter('home_apartment', 'door')));   // дверь → улица → Часовня
    await game.waitLevel('CHAPEL');
    await game.click(...hotspotCenter('chapel', 'snail'));
    const smokeAppears = (key: string) => page.waitForFunction(texture => {
        const scene = (window as unknown as { __levelScene?: {
            children: { list: { name: string; texture?: { key: string }; alpha: number }[] };
        } }).__levelScene;
        return scene?.children.list.some(child => child.name === 'snail-smoke'
            && child.texture?.key === texture && child.alpha > 0.6);
    }, key);
    await smokeAppears('anim_smoke_cat');
    await expect(page.locator('[data-test=dialog]')).toBeVisible();
    await Promise.all([smokeAppears('anim_smoke_key'), game.settle()]);
    const st = await game.state();
    expect(st?.flags).toContain('CHAPEL_BRIEFED');
    expect(await game.inv()).not.toContain('ITEM_LOUPE');         // лупа — в шкафчике наверху
    await expect(page.locator('[data-test=notebook-btn]')).toHaveCount(1);

    await game.act(() => game.click(...hotspotCenter('chapel', 'stairs')));   // лестница → второй этаж башни
    await game.waitLevel('CHAPEL', 'tower');
    expect((await game.state())?.screen).toBe('tower');
    expect(await game.act(() => game.click(...hotspotCenter('tower_mechanism', 'cabinet')))).toBe('overlay');   // шкафчик → P-GEARS
    await page.waitForTimeout(600);
    const at = async (x: number, y: number) => { const r = (await page.locator('canvas').boundingBox())!; return { x: r.x + (x * r.width) / 1920, y: r.y + (y * r.height) / 1080 }; };
    const drag = async (from: [number, number], to: [number, number]) => {
        const a = await at(...from), b = await at(...to);
        await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 8 }); await page.mouse.up();
        await page.waitForTimeout(200);
    };
    await drag([750, 800], [720, 520]);    // малая → P3
    await drag([820, 800], [880, 520]);    // малая → P5
    await drag([890, 800], [1120, 520]);   // средняя → P4
    const crank = await at(620, 880);
    await page.mouse.click(crank.x, crank.y);                      // «Крутить»
    await game.overlayClosed();
    await game.settle();
    expect(await game.inv()).toContain('ITEM_LOUPE');
    expect((await game.state())?.flags).toContain('TOWER_CABINET_OPEN');
    await game.act(() => game.click(...hotspotCenter('tower_mechanism', 'to_chapel')));   // вниз в Часовню
    await game.waitLevel('CHAPEL', 'chapel');

    await game.act(() => game.click(...hotspotCenter('chapel', 'door')));   // дверь Часовни → площадь, записка М1
    await game.waitLevel('SQUARE');
    expect((await game.state())?.flags).toContain('SQUARE_REACHED');
    await expect(page.locator('[data-test=map-btn]')).toBeVisible();
    expectNoErrors(game.errors);
});
