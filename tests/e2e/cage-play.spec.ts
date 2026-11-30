import { test, expect, type Page } from '@playwright/test';
import { expectNoErrors, openGame, startNewGame, type Game } from './helpers';
import { BOXES_START, gridPoint, push, solvePushes, type BoxesState } from '../../src/puzzles/logic/cage';
import { clickOffsetFor } from '../../src/game/scenes/SpitzEpisode';

const fire = (p: Page, steps: unknown[]) => p.evaluate(s => { void (window as unknown as { __levelScene: { runScript(s: unknown[]): Promise<void> } }).__levelScene.runScript(s); }, steps);

/** Эпизод держит сцену «занятой», поэтому game.settle() не годится: просто прокликиваем реплики, пока они идут. */
async function lines(p: Page, quietMs = 900) {
    let quiet = 0;
    const t0 = Date.now();
    while (quiet < quietMs && Date.now() - t0 < 60_000) {
        const d = p.locator('[data-test=dialog]');
        if (await d.count()) { quiet = 0; await d.click({ force: true, timeout: 1000 }).catch(() => {}); await p.waitForTimeout(150); continue; }
        await p.waitForTimeout(150);
        quiet += 150;
    }
}

/** Ждём, пока эпизод закончит ход (анимации и реплики): клики во время хода игнорируются. */
async function turnDone(p: Page) {
    const idle = () => p.evaluate(() => {
        const sc = (window as unknown as { __levelScene: { episode: { busy: boolean } | null; talking: number } }).__levelScene;
        return !sc.episode || (!sc.episode.busy && sc.talking === 0);
    });
    const t0 = Date.now();
    while (Date.now() - t0 < 60_000) {
        await lines(p, 300);
        if (await idle()) return;
    }
    throw new Error('episode turn did not finish');
}

/** Игра до клетки: флаги через ?debug, затем Улитка → «Посиди на её месте» → эпизод за шпица. */
async function toCage(game: Game) {
    await startNewGame(game);
    await fire(game.p, [
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'NOTEBOOK_GOT' },
        { setFlag: 'SQUARE_REACHED' }, { setFlag: 'EXPRESS_SOLVED' }, { setFlag: 'SVETA_THAWED' }, { giveItem: 'ITEM_LOUPE' },
        { giveClue: 'CLUE_CAT_HAT' }, { giveClue: 'CLUE_FUR' }, { giveClue: 'CLUE_PAWS' }, { giveClue: 'CLUE_SVETA' }, { giveClue: 'CLUE_TWO_SPIRITS' },
        { goto: { level: 'CHAPEL' } },
    ]);
    await game.waitLevel('CHAPEL', 'chapel');
    await game.click(1160, 770);                       // Улитка → клетка
    for (let i = 0; i < 100 && !(await game.p.locator('[data-test=spitz-bar]').count()); i++) await lines(game.p, 300);
    await game.p.locator('[data-test=spitz-bar]').waitFor({ timeout: 30_000 });
}

test('эпизод за шпица: нюх, лесенка из коробок, лай наверху, стопор — Ксюша свободна', async ({ page }) => {
    test.setTimeout(420_000);
    const game = await openGame(page);
    await toCage(game);

    const settle = () => turnDone(page);
    await game.click(400, 740);                        // клетка → нюх
    await settle();
    let state: BoxesState = BOXES_START;
    for (const m of solvePushes(BOXES_START)) {
        const c = gridPoint(state.boxes[m.box].row, state.boxes[m.box].col);
        const off = clickOffsetFor(m.dir);
        await game.click(c.x + off.x, c.y + off.y);
        await page.waitForTimeout(100);
        await settle();
        state = push(state, m.box, m.dir);
    }
    const top = gridPoint(0, 5);
    await game.click(top.x, top.y);                    // клик по лесенке — залезть
    await settle();
    await page.locator('[data-test=spitz-bark]').click();   // «Гав!» наверху, в глаза
    await settle();
    await game.click(400, 535);                        // стопор
    await settle();
    await page.waitForFunction(() => (window as unknown as { __levelScene: { registryState(): { flags: Record<string, boolean> } } }).__levelScene.registryState().flags.CAGE_DONE, null, { timeout: 60_000 });
    expect((await game.state())?.flags).toContain('CAGE_DONE');
    expectNoErrors(game.errors);
});

test('перезагрузка посреди эпизода: снова управление шпицем, коробки на старте', async ({ page }) => {
    test.setTimeout(300_000);
    const game = await openGame(page);
    await toCage(game);
    const start = gridPoint(1, 2);
    const off = clickOffsetFor('back');
    await game.click(start.x + off.x, start.y + off.y);   // сдвинули среднюю коробку
    await page.waitForTimeout(1500);
    await page.reload();
    await page.click('[data-test=menu-continue]');
    await page.locator('[data-test=spitz-bar]').waitFor({ timeout: 60_000 });
    const pos = await page.evaluate(() => { const s = (window as unknown as { __levelScene: { getSprite(n: string): { x: number; y: number } } }).__levelScene.getSprite('box_m'); return { x: s.x, y: s.y }; });
    expect(pos).toEqual(start);
    expect((await game.state())?.flags).not.toContain('CAGE_DONE');
});
