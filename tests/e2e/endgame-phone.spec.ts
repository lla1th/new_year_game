import { test, devices } from '@playwright/test';
import { openGame } from './helpers';
import { playEndgame } from './endgame';

const pixel = devices['Pixel 7'];
test.use({ viewport: { width: 915, height: 412 }, userAgent: pixel.userAgent, deviceScaleFactor: pixel.deviceScaleFactor, isMobile: true, hasTouch: true });

test('финал на телефоне (Pixel 7, альбомная): клетка, озарение, лес, пещера, башня, площадь, Курьер', async ({ page }) => {
    test.setTimeout(900_000);
    await playEndgame(await openGame(page));
});
