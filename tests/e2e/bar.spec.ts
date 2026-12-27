import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { playDuel } from './duel';
import { expectNoErrors, hotspotCenter as hc, openGame, startNewGame } from './helpers';

const read = (f: string) => JSON.parse(readFileSync(`public/data/${f}`, 'utf8'));
const texts = read('texts/ru.json') as Record<string, string>;
const rounds = (read('dialogs.json').bar_toasts as { choices?: { key: string; correct?: boolean }[] }[]).filter(l => l.choices);

/** Бар руками: вход с площади, ошибка в первом тосте, три верных ответа, пробка и выход. */
for (const [name, viewport] of [['компьютер', { width: 1280, height: 720 }], ['телефон', { width: 844, height: 390 }]] as const) {
    test(`бар «Без пяти»: ${name}`, async ({ page }) => {
        test.setTimeout(420_000);
        await page.setViewportSize(viewport);
        const full = name === 'компьютер';   // телефон начинает сразу в баре: спор уже слышали
        const shot = (n: string) => page.screenshot({ path: `test-results/bar/${viewport.width}-${n}.png` });
        const game = await openGame(page);
        await startNewGame(game);
        await page.evaluate(full => { void (window as unknown as { __levelScene: { runScript(s: unknown[]): unknown } }).__levelScene.runScript([
            ...['HOME_SPITZ_FREED', 'HOME_NAME_CHOSEN', 'HOME_NOTEBOOK_GOT', 'HOME_LEFT', 'CHAPEL_BRIEFED', 'TOWER_CABINET_OPEN', 'TOWER_LOUPE_GOT', 'SQUARE_REACHED', ...(full ? [] : ['SQUARE_BAR_HEARD'])]
                .map(f => ({ setFlag: f })), { goto: { level: 'SQUARE', screen: full ? 'square' : 'bar' } }]); }, full);
        if (full) {
            await game.waitLevel('SQUARE', 'square');
            await shot('square');
            await game.click(...hc('square', 'to_bar'));
        }
        await game.waitLevel('SQUARE', 'bar');
        await shot('bar');
        // Зал шире экрана: точка мира → точка кадра.
        const click = async (id: string) => {
            const [x, y] = hc('square_bar', id);
            await game.click(x - await page.evaluate(() => (window as unknown as { __levelScene: { cameras: { main: { scrollX: number } } } }).__levelScene.cameras.main.scrollX), y);
        };
        await click('hmurych');

        const pick = async (key: string) => {
            const button = page.locator('.choice', { hasText: texts[key] });
            await expect(async () => {
                if (!await button.count()) await page.locator('[data-test=dialog]').click({ force: true, timeout: 1000 });
                expect(await button.count()).toBe(1);
            }).toPass({ timeout: 60_000, intervals: [150] });
            await shot(key);
            // Все варианты целиком на экране.
            for (const b of await page.locator('.choice').all()) {
                const r = (await b.boundingBox())!;
                expect(r.y + r.height).toBeLessThanOrEqual(viewport.height);
                expect(r.x + r.width).toBeLessThanOrEqual(viewport.width);
            }
            await button.click();
        };
        await pick(rounds[0].choices!.find(c => c.correct === false)!.key);
        for (const r of rounds) await pick(r.choices!.find(c => c.correct)!.key);
        expect(await game.settle()).toBe('overlay');
        await playDuel(game, shot);
        await game.settle();
        expect(await game.inv()).toContain('ITEM_CORK');
        await shot('done');
        await click('to_square');
        await game.waitLevel('SQUARE', 'square');
        expectNoErrors(game.errors);
    });
}
