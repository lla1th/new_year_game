import { test, expect } from '@playwright/test';
import { expectNoErrors, openGame, startNewGame } from './helpers';

/** Пролог как игрок: клики и перетаскивание предметов, без debug-флагов. Координаты — по картам tools/maps. */
test('пролог руками: мандарин, колбаса, имя, Часовня, площадь', async ({ page }) => {
    test.setTimeout(300_000);
    const game = await openGame(page);
    await startNewGame(game);

    await game.act(() => game.click(1070, 640));                  // стол → мандарин
    await game.act(async () => game.drag(await game.slot('ITEM_TANGERINE'), 300, 650));   // шпиц чихает, мандарин съеден
    expect(await game.inv()).not.toContain('ITEM_TANGERINE');
    await game.act(() => game.click(1450, 500));                  // холодильник → колбаса
    await game.act(async () => game.drag(await game.slot('ITEM_SAUSAGE'), 300, 650));     // шпиц вылез, имя
    expect((await game.state())?.flags).toContain('HOME_SPITZ_FREED');

    await game.act(() => game.click(1730, 500));                  // дверь → улица → Часовня
    await game.waitLevel('CHAPEL');
    await game.act(() => game.click(1160, 780));                  // Улитка: брифинг
    const st = await game.state();
    expect(st?.flags).toContain('CHAPEL_BRIEFED');
    expect(await game.inv()).toContain('ITEM_LOUPE');

    await game.act(() => game.click(160, 580));                   // дверь Часовни → площадь, записка М1
    await game.waitLevel('SQUARE');
    expect((await game.state())?.flags).toContain('SQUARE_REACHED');
    await expect(page.locator('[data-test=map-btn]')).toBeVisible();
    expectNoErrors(game.errors);
});
