import { test } from '@playwright/test';
import { openGame } from './helpers';
import { playEndgame } from './endgame';

test('финал на компьютере: клетка, озарение, лес, пещера, башня, площадь, Курьер', async ({ page }) => {
    test.setTimeout(900_000);
    await playEndgame(await openGame(page));
});
