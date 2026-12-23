import { test, devices } from '@playwright/test';
import { openGame } from './helpers';
import { playEndgame } from './endgame';

const pixel = devices['Pixel 7'];
test.use({ viewport: { width: 915, height: 412 }, userAgent: pixel.userAgent, deviceScaleFactor: pixel.deviceScaleFactor, isMobile: true, hasTouch: true });

test('финал в альбомном режиме на Pixel 7: от клетки до обратного билета после титров', async ({ page }) => {
    test.setTimeout(900_000);
    const game = await openGame(page);
    // Отладочная панель есть только с ?debug=1 и на узком экране закрывает кнопку «Налево» в лесу.
    await page.addStyleTag({ content: '[data-test=debug-panel] { display: none !important; }' });
    await playEndgame(game);
});
