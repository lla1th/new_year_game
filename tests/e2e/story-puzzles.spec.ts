import { expect, test, type Page } from '@playwright/test';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';
import { HELP_AFTER } from '../../src/puzzles/logic/sacks';
import { PRYANYA } from '../../src/puzzles/logic/hide';
import type { Fork } from '../../src/puzzles/logic/tracks';
import { expectNoErrors, openGame, type Game } from './helpers';
import { chooseTrail, control, field, narrowCookies, playSacks, playTracks, press } from './story-puzzles';

/* Три загадки «След Василисы», «Завал на складе», «Который из них Пряня?» — мышью на ПК и пальцем на iPhone. */

type Handle = { __levelScene: { openPuzzle(id: string): Promise<boolean> }; __result?: boolean };

async function start(page: Page): Promise<Game> {
    test.setTimeout(240_000);
    const fixture = new GameStateModel();
    fixture.levelId = 'SQUARE';
    fixture.screenId = 'tree';
    fixture.setFlag('SQUARE_REACHED');
    await page.addInitScript(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), { key: SAVE_KEY, save: fixture.toSaveData() });
    const game = await openGame(page);
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
        game.click = async (x, y) => {
            const r = (await page.locator('canvas').boundingBox())!;
            await page.touchscreen.tap(r.x + x * r.width / 1920, r.y + y * r.height / 1080);
        };
    }
    await page.locator('[data-test=menu-continue]').click({ force: true });
    await game.waitLevel('SQUARE', 'tree');
    await page.addStyleTag({ content: '[data-test=debug-panel] { display: none }' });   // на телефоне закрывает «Налево»
    return game;
}

async function open(game: Game, id: string) {
    await game.p.evaluate(id => {
        const w = window as unknown as Handle;
        delete w.__result;
        void w.__levelScene.openPuzzle(id).then(solved => { w.__result = solved; });
    }, id);
    await game.overlay();
}
const result = (p: Page) => expect.poll(() => p.evaluate(() => (window as unknown as Handle).__result), { timeout: 15_000 });
const shot = async (game: Game, name: string) => {
    if (process.env.SHOTS_DIR) await game.p.screenshot({ path: `${process.env.SHOTS_DIR}/${name}-${game.p.viewportSize()!.width}.png` });
};
const text = async (game: Game, name: string) => (await control(game.p, name)).text;

function suite() {
    test('след Василисы: ошибка объясняет следы, нюх убирает тропу, верная тропа решает', async ({ page }) => {
        const game = await start(page);
        await open(game, 'P-ECHO-1');
        await shot(game, 'tracks-start');
        await press(game, 'tracks-go-right');                     // снег ещё не смахнули
        expect((await field<{ solved: boolean }>(page, 'state')).solved).toBe(false);
        await chooseTrail(game, 'left');
        await expect.poll(() => text(game, 'tracks-status')).toContain('заяц');
        await shot(game, 'tracks-wrong');
        await playTracks(game, 1);
        await result(page).toBe(true);
        for (const fork of [2, 3] as Fork[]) {
            await open(game, `P-ECHO-${fork}`);
            await press(game, 'tracks-sniff');
            await expect.poll(() => text(game, 'tracks-status')).toContain('Шпиц понюхал');
            await page.waitForTimeout(300);
            await shot(game, `tracks-${fork}`);
            await playTracks(game, fork);
            await result(page).toBe(true);
        }
        expectNoErrors(game.errors);
    });

    test('завал на складе: «Сначала», записка М3 после 15 ходов, подсказка хода и решение', async ({ page }) => {
        const game = await start(page);
        await open(game, 'P-SACKS');
        await shot(game, 'sacks-start');
        await press(game, 'sacks-place-0');
        await press(game, 'sacks-place-1');                       // занято: мешок остаётся на крюке
        await expect.poll(() => text(game, 'sacks-status')).toContain('больше трёх');
        await page.waitForTimeout(400);
        await shot(game, 'sacks-held');
        for (let i = 0; i < HELP_AFTER; i++) {
            if (i) await press(game, `sacks-place-${i % 2 ? 3 : 0}`);
            await press(game, `sacks-place-${i % 2 ? 0 : 3}`);
        }
        await expect(page.locator('[data-test=note-text]')).toContainText('Тележка — тоже место');
        await page.locator('[data-test=note]').click({ force: true });
        await expect(page.locator('[data-test=note]')).toHaveCount(0);
        await press(game, 'sacks-reset');
        await expect.poll(() => text(game, 'sacks-status'), { timeout: 12_000 }).toContain('Шпиц');
        await shot(game, 'sacks-hint');
        await playSacks(game);
        await result(page).toBe(true);
        expectNoErrors(game.errors);
    });

    test('который из них Пряня: приметы, лишние, обман про пуговицы', async ({ page }) => {
        const game = await start(page);
        await open(game, 'P-HIDE');
        await shot(game, 'hide-start');
        await press(game, `hide-${PRYANYA}`);
        await expect.poll(() => text(game, 'hide-status')).toContain('спросить Кондитера');
        const pair = await narrowCookies(game);
        expect(pair).toHaveLength(2);
        await expect.poll(() => text(game, 'hide-status')).toContain('Кажется, три');
        await shot(game, 'hide-pair');
        await press(game, `hide-${pair.find(i => i !== PRYANYA)}`);
        await expect.poll(() => text(game, 'hide-status')).toContain('Две пуговицы');
        await shot(game, 'hide-angry');
        await game.overlayClosed();
        await result(page).toBe(true);
        expectNoErrors(game.errors);
    });

    test('крестик закрывает загадку на весь экран', async ({ page }) => {
        const game = await start(page);
        for (const id of ['P-ECHO-1', 'P-SACKS', 'P-HIDE']) {
            await open(game, id);
            await press(game, 'overlay-close');
            await result(page).toBe(false);
        }
        expectNoErrors(game.errors);
    });
}

test.describe('ПК', () => suite());
test.describe('iPhone', () => {
    test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    suite();
});
