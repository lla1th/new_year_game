import { test, expect } from '@playwright/test';
import { expectNoErrors, hotspotCenter, openGame, startNewGame } from './helpers';
import { control, press } from './story-puzzles';

/** Пролог как игрок: клики и перетаскивание предметов, без debug-флагов. Координаты — по картам tools/maps. */
test('пролог руками: блокнот, колбаса, имя, Часовня, площадь', async ({ page }) => {
    test.setTimeout(900_000);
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
    const drag = async (spare: string, peg: string) => {
        const from = await control(page, `gears-spare-${spare}`), to = await control(page, `gears-peg-${peg}`);
        const a = await at(from.x, from.y), b = await at(to.x, to.y);
        await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 8 }); await page.mouse.up();
        await page.waitForTimeout(200);
    };
    await drag('0', 'lowerLeft');     // малая
    await drag('3', 'lowerMiddle');   // большая
    await drag('2', 'lowerRight');    // средняя
    await press(game, 'gears-crank');   // крутить ручку
    const lockReady = () => page.waitForFunction(() => {
        const level = (window as unknown as { __levelScene: { scene: { get(key: string): { data_: { screen: { exposed: boolean; busy: boolean } } } } } }).__levelScene;
        const screen = level.scene.get('OverlayScene').data_.screen;
        return screen.exposed && !screen.busy;
    });
    await lockReady();
    for (const ring of [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2]) {
        await press(game, `gears-ring-${ring}`);
        await lockReady();
    }
    await press(game, 'gears-bolt');   // потянуть засов
    await game.overlayClosed();
    await game.settle();
    expect(await game.inv()).not.toContain('ITEM_LOUPE');
    expect((await game.state())?.flags).toContain('TOWER_LOUPE_GOT');
    expect((await game.state())?.flags).toContain('TOWER_CABINET_OPEN');
    await game.act(() => game.click(...hotspotCenter('tower_mechanism', 'to_chapel')));   // вниз в Часовню
    await game.waitLevel('CHAPEL', 'chapel');

    await game.act(() => game.click(...hotspotCenter('chapel', 'door')));   // дверь Часовни → площадь, записка М1
    await game.waitLevel('SQUARE');
    expect((await game.state())?.flags).toContain('SQUARE_REACHED');
    await expect(page.locator('[data-test=map-btn]')).toBeVisible();
    expectNoErrors(game.errors);
});
