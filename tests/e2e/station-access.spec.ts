import { expect, test } from '@playwright/test';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';
import { fire } from './episode';
import { expectNoErrors, hotspotCenter, openGame } from './helpers';

test('на вокзал можно прийти без билета, а у турникета останавливает морж', async ({ page }) => {
    const fixture = new GameStateModel();
    fixture.levelId = 'SQUARE';
    fixture.screenId = 'square';
    fixture.setFlag('SQUARE_REACHED');
    fixture.setFlag('TOWER_CABINET_OPEN');
    await page.addInitScript(({ key, save }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    }, { key: SAVE_KEY, save: fixture.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('SQUARE', 'square');

    await game.act(() => game.click(1280, 520));
    expect(await game.state()).toMatchObject({ level: 'STATION', screen: 'platform' });
    expect((await game.state())?.flags).not.toContain('FACTORY_DONE');
    expect(await game.inv()).not.toContain('ITEM_TRAIN_TICKET');

    await game.click(1100, 875);
    await expect(page.locator('[data-test=dialog-text]')).toContainText('В вагон без билета не пускаем', { timeout: 25_000 });
    await game.settle();
    expect((await game.state())?.flags).not.toContain('STATION_TURNSTILE_OPEN');

    await fire(page, [{ giveItem: 'ITEM_TRAIN_TICKET' }]);
    await game.settle();
    await game.act(() => game.click(...hotspotCenter('station_platform', 'walrus')));
    expect((await game.state())?.flags).toContain('STATION_TURNSTILE_OPEN');
    expect(await game.inv()).not.toContain('ITEM_TRAIN_TICKET');
    expectNoErrors(game.errors);
});
