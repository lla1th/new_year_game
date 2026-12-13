import { test } from '@playwright/test';
import { openGame } from './helpers';
import { playEndgame } from './endgame';

test('финал на компьютере: от клетки до обратного билета после титров', async ({ page }) => {
    test.setTimeout(900_000);
    await playEndgame(await openGame(page));
});
