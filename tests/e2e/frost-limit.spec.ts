import { expect, test } from '@playwright/test';
import { openGame, startNewGame, expectNoErrors } from './helpers';
import { press } from './story-puzzles';
import { AURORA, HORIZONTAL, VERTICAL, hint, matches, startGoal, STAGES, swap, type FrostGoal } from '../../src/puzzles/logic/frost';

interface Screen {
    stage: number;
    moves: number;
    stock: number[];
    tiles: number[];
    goal: FrostGoal;
    busy: boolean;
    action: {caption: {text: string}};
    paint(): void;
    setChallenge(): void;
    startAttempt(): void;
}
type DebugWindow = { __levelScene: {
    openPuzzle(id: string): Promise<boolean>;
    scene: { get(k: string): { data_: { screen: Screen } } };
} };

test('последний ход, повтор второго уровня и победа на последнем ходу', async ({page}) => {
    const game = await openGame(page);
    await startNewGame(game);
    await page.evaluate(() => { void (window as unknown as DebugWindow).__levelScene.openPuzzle('P-FROST'); });
    await game.overlay();
    const screen = await page.evaluateHandle(() => (window as unknown as DebugWindow).__levelScene.scene.get('OverlayScene').data_.screen);
    const cell = (i: number) => press(game, `frost-${i}`);
    const read = () => screen.evaluate(s => ({ moves: s.moves, stage: s.stage, stock: s.stock, goal: s.goal, action: s.action.caption.text }));
    const play = async (pair: number[]) => {
        for (const i of pair) await cell(i);
        await page.waitForFunction(s => !s.busy, screen);
    };
    // Place the player one move away from losing, independent of random cascades.
    const tiles = await screen.evaluate((s, goal) => {
        s.stage = 1;
        s.setChallenge();
        s.startAttempt();
        s.goal = goal;
        s.moves = 1;
        s.stock = [0, 1, 0];
        s.paint();
        return s.tiles;
    }, { ...startGoal(1), stars: 999 });
    const good = hint(tiles, []);
    const bad = tiles.findIndex((_, i) => i % 7 < 6 && !swap(tiles, i, i+1));
    await press(game, 'frost-hint');
    await play([bad, bad+1]);
    expect((await read()).moves).toBe(1);
    await play(good);
    expect(await read()).toMatchObject({ moves: 0, stage: 1, action: 'Переиграть уровень' });
    if (process.env.SHOTS_DIR) await page.screenshot({path: process.env.SHOTS_DIR + '/frost-retry.png'});
    await press(game, 'frost-hint');
    expect(await read()).toMatchObject({ moves: STAGES[1].moves, stage: 1, stock: STAGES[1].stock, goal: startGoal(1) });
    const board = await screen.evaluate(s => s.tiles);
    const pair = hint(board, []);
    await screen.evaluate((s, index) => {
        s.moves = 1;
        s.goal.stars = s.goal.gifts = 0;
        s.goal.ice[index] = 1;
        s.paint();
    }, [...matches(swap(board, pair[0], pair[1])!)][0]);
    await play(pair);
    expect(await read()).toMatchObject({ moves: 0, action: 'Следующий уровень' });
    await press(game, 'frost-hint');
    expect(await read()).toMatchObject({ moves: STAGES[2].moves, stage: 2, goal: startGoal(2) });
    expectNoErrors(game.errors);
});

test('четвёрка, пятёрка и объединение соседних бонусов за один ход', async ({page}) => {
    const game = await openGame(page);
    await startNewGame(game);
    await page.evaluate(() => { void (window as unknown as DebugWindow).__levelScene.openPuzzle('P-FROST'); });
    await game.overlay();
    const screen = await page.evaluateHandle(() => (window as unknown as DebugWindow).__levelScene.scene.get('OverlayScene').data_.screen);
    const play = async (a: number, b: number) => {
        for (const i of [a,b]) await press(game, `frost-${i}`);
        await page.waitForFunction(s => !s.busy, screen);
    };
    const board = () => Array.from({length: 49}, (_, i) => (Math.floor(i / 7) + i % 7) % 5);
    const set = (tiles: number[]) => screen.evaluate((s,t) => { s.tiles = t; s.paint(); }, tiles);
    for (const length of [4,5]) {
        const tiles = board();
        tiles.splice(0, 7, 0,0,2,0,length === 4 ? 4 : 0,1,2);
        tiles[9] = 0;
        await set(tiles);
        await play(9,2);
        expect(await screen.evaluate(s => s.tiles[2])).toBe(length === 4 ? HORIZONTAL : AURORA);
    }
    const tiles = board();
    tiles[23] = HORIZONTAL;
    tiles[24] = AURORA;
    tiles[12] = VERTICAL;
    await set(tiles);
    if (process.env.SHOTS_DIR) {
        await page.waitForTimeout(150);
        await page.screenshot({path: process.env.SHOTS_DIR + '/frost-bonuses.png'});
    }
    await play(23,24);
    expect(await screen.evaluate(s => s.moves)).toBe(STAGES[0].moves - 3);
    expect(await screen.evaluate(s => s.goal.ice[24])).toBeLessThan(2);
    expectNoErrors(game.errors);
});
