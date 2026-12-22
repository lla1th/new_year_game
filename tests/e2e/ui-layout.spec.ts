import { expect, test, type Page } from '@playwright/test';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';
import { HOME_HINT_KEY } from '../../src/ui/homeScreenHint';
import { MAIN_CLUE_IDS } from '../../src/game/data/types';
import { expectNoErrors, openGame } from './helpers';

/**
 * Раскладка интерфейса: ПК и все размеры iPhone 12–18 с «Домой» и вырезом (боком, игра с экрана «Домой»).
 * Движок — Chromium с подставленной безопасной зоной: сам Safari этот тест не проверяет.
 * SHOTS_DIR — папка для скриншотов.
 */
const PHONES = [
    { name: 'iphone-12-13-14', width: 844, height: 390, inset: 47 },
    { name: 'iphone-12-13-promax', width: 926, height: 428, inset: 47 },
    { name: 'iphone-15-16', width: 852, height: 393, inset: 59 },
    { name: 'iphone-15-16-plus', width: 932, height: 430, inset: 59 },
    { name: 'iphone-16-17-18-pro', width: 874, height: 402, inset: 62 },
    { name: 'iphone-16-17-18-promax', width: 956, height: 440, inset: 62 },
];
const HOME = 21;
test.use({ actionTimeout: 10_000 });
type Box = { x: number; y: number; width: number; height: number };
const q = (name: string) => `[data-test=${name}]`;
const overlap = (a: Box, b: Box) => a.x + a.width - 1 > b.x && b.x + b.width - 1 > a.x && a.y + a.height - 1 > b.y && b.y + b.height - 1 > a.y;

async function start (page: Page, screenId = 'square') {
    const save = new GameStateModel();
    save.levelId = 'SQUARE';
    save.screenId = screenId;
    for (const flag of ['HOME_SPITZ_FREED', 'HOME_NAME_CHOSEN', 'HOME_NOTEBOOK_GOT', 'HOME_LEFT', 'CHAPEL_BRIEFED', 'TOWER_CABINET_OPEN', 'SQUARE_REACHED', 'FAIR_LIT'] as const) save.setFlag(flag);
    for (const item of ['ITEM_SHOVEL', 'ITEM_COCOA', 'ITEM_HOOK'] as const) save.addItem(item);
    for (const clue of MAIN_CLUE_IDS.slice(0, 5)) save.addClue(clue);
    await page.addInitScript(({ key, data, hint }) => {
        localStorage.setItem(key, JSON.stringify(data));
        localStorage.setItem(hint, '1');
    }, { key: SAVE_KEY, data: save.toSaveData(), hint: HOME_HINT_KEY });
    const game = await openGame(page);
    await page.addStyleTag({ content: '.debug { display: none !important; }' });   // панель отладки игрок не видит
    return game;
}

const run = (page: Page, steps: unknown[]) => page.evaluate(s => {
    void (window as unknown as { __levelScene: { runScript (steps: unknown[]): Promise<void> } }).__levelScene.runScript(s);
}, steps);
const boxes = (page: Page, selector: string) => page.locator(selector).evaluateAll(list => list.map(e => {
    const { x, y, width, height } = e.getBoundingClientRect();
    return { x, y, width, height, name: e.getAttribute('data-test') ?? e.textContent?.trim() ?? '' };
}).filter(b => b.width));

for (const phone of PHONES) {
    test.describe(phone.name, () => {
        test.use({ viewport: { width: phone.width, height: phone.height }, isMobile: true, hasTouch: true });

        test('всё в безопасной зоне, нажимается пальцем и не перекрывается', async ({ page }) => {
            const cdp = await page.context().newCDPSession(page);
            await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: phone.inset, right: phone.inset, bottom: HOME, top: 0 } });
            const shot = async (name: string) => {
                if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${phone.name}-${name}.png` });
            };
            /** Кнопки окна: в безопасной зоне, не меньше 44 точек, друг друга не закрывают. */
            const check = async (selector: string) => {
                const list = await boxes(page, selector);
                expect(list.length).toBeGreaterThan(0);
                for (const b of list) {
                    const where = `${selector} «${b.name}» ${JSON.stringify(b)}`;
                    expect(b.width, where).toBeGreaterThanOrEqual(43.9);
                    expect(b.height, where).toBeGreaterThanOrEqual(43.9);
                    // Прозрачная часть зоны касания может заходить за край на 3 точки, сама кнопка — нет.
                    expect(b.x, where).toBeGreaterThanOrEqual(phone.inset - 3.5);
                    expect(b.x + b.width, where).toBeLessThanOrEqual(phone.width - phone.inset + 3.5);
                    expect(b.y, where).toBeGreaterThanOrEqual(0);
                    expect(b.y + b.height, where).toBeLessThanOrEqual(phone.height - HOME + 0.5);
                }
                for (const [i, a] of list.entries()) for (const b of list.slice(i + 1)) {
                    expect(overlap(a, b), `${selector}: «${a.name}» и «${b.name}»`).toBe(false);
                }
                return list;
            };

            const game = await start(page);
            await expect(page.locator(q('menu-continue'))).toBeVisible({ timeout: 60_000 });
            await check('.menu .buttons button');
            await shot('menu');
            await page.locator(q('menu-continue')).tap();
            await game.waitLevel('SQUARE', 'square');

            // Игра: инвентарь закрыт, на сумке — число предметов.
            const hud = await check(`${q('hud')} button, ${q('bag')}`);
            expect(hud).toHaveLength(6);
            await expect(page.locator(q('inventory'))).toBeHidden();
            await expect(page.locator(q('bag-count'))).toHaveText('3');
            await shot('game');

            // Открыли — ячейки рядом с сумкой, HUD не задет; Ксюша пошла — закрылся.
            await page.locator(q('bag')).tap();
            await check(`${q('hud')} button, ${q('bag')}, [data-slot]`);
            await shot('bag');
            const canvas = (await page.locator('canvas').boundingBox())!;
            await page.touchscreen.tap(canvas.x + canvas.width * .6, canvas.y + canvas.height * .8);
            await expect(page.locator(q('inventory'))).toBeHidden();
            await game.settle();

            // Диалог не мешает кнопке «дальше».
            await run(page, [{ say: 'ksyusha', key: 'chapel.door.locked' }]);
            await expect(page.locator(`${q('dialog')} .next`)).toBeVisible({ timeout: 20_000 });
            await shot('dialog');
            await game.settle();

            await run(page, [{ openTalk: 'nika' }]);
            await expect(page.locator(q('talk-close'))).toBeVisible();
            await check(`${q('talk-menu')} button`);
            await shot('talk');
            await page.locator(q('talk-close')).tap();
            await game.settle();

            await page.locator(q('notebook-btn')).tap();
            await check('.book .tabs button, .book [data-test=nb-close]');
            await shot('notebook');
            await page.locator(q('nb-tab-clues')).tap();
            await shot('notebook-clues');
            await page.locator(q('nb-close')).tap();

            await page.locator(q('map-btn')).tap();
            await check(q('map-close'));
            await shot('map');
            await page.locator(q('map-close')).tap();

            await page.locator(q('pause')).tap();
            await check('.box button');
            await shot('pause');
            await page.locator(q('pause-settings')).tap();
            await check('.panel button');
            await shot('settings');
            expectNoErrors(game.errors);
        });
    });
}

for (const size of [{ width: 1920, height: 1080 }, { width: 1280, height: 720 }]) {
    test.describe(`ПК ${size.width}×${size.height}`, () => {
        test.use({ viewport: size });

        test('поля сетки, подпись при наведении, инвентарь всегда открыт', async ({ page }) => {
            const k = size.width / 1920;
            const shot = async (name: string) => {
                if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/pc${size.width}-${name}.png` });
            };
            const game = await start(page);
            await expect(page.locator(q('menu-continue'))).toBeVisible({ timeout: 60_000 });
            await shot('menu');
            await page.locator(q('menu-continue')).click();
            await game.waitLevel('SQUARE', 'square');
            await expect(page.locator(q('bag'))).toHaveCount(0);

            // Правый край кнопок — на поле сетки 48, инвентарь — по центру экрана.
            const hud = await boxes(page, `${q('hud')} button`);
            expect(size.width - Math.max(...hud.map(b => b.x + b.width))).toBeCloseTo(48 * k, 0);
            expect(new Set(hud.map(b => Math.round(b.y))).size).toBe(1);
            const tray = (await page.locator(q('inventory')).boundingBox())!;
            expect(tray.x + tray.width / 2).toBeCloseTo(size.width / 2, 0);

            const tip = page.locator(`${q('notebook-btn')} .tip`);
            await expect(tip).toHaveCSS('opacity', '0');
            await page.locator(q('notebook-btn')).hover();
            await expect(tip).toHaveCSS('opacity', '1');
            await shot('game');

            await run(page, [{ say: 'ksyusha', key: 'chapel.door.locked' }]);
            await expect(page.locator(`${q('dialog')} .next`)).toBeVisible({ timeout: 20_000 });
            await shot('dialog');
            await game.settle();
            await run(page, [{ openTalk: 'nika' }]);
            await expect(page.locator(q('talk-close'))).toBeVisible();
            await shot('talk');
            await page.locator(q('talk-close')).click();
            await game.settle();
            await page.locator(q('notebook-btn')).click();
            await page.locator(q('nb-tab-clues')).click();
            await shot('notebook-clues');
            await page.locator(q('nb-close')).click();
            await page.locator(q('map-btn')).click();
            await expect(page.locator(q('map-close'))).toBeVisible();
            await shot('map');
            await page.locator(q('map-close')).click();
            await page.locator(q('pause')).click();
            await shot('pause');
            await page.locator(q('pause-settings')).click();
            await shot('settings');
            expectNoErrors(game.errors);
        });
    });
}
