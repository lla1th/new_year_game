import type { Game } from './helpers';
import { expect } from '@playwright/test';
import { press } from './story-puzzles';
import { complete, hint, STAGES, TOOLS, type FrostGoal } from '../../src/puzzles/logic/frost';

export async function playFrost(game: Game) {
    await game.overlay();
    const cell = (i: number) => press(game, `frost-${i}`);
    let stage = -1;
    let expectedMoves = 0;
    let newAttempt = true;
    for (let turn = 0; turn < 300; turn++) {
        const ready = await game.p.waitForFunction(() => {
            const scene = (window as unknown as { __levelScene: { scene: { get(k: string): {
                data_: { screen: { busy: boolean; moves: number; tiles: number[]; goal: FrostGoal; stage: number; stock: number[]; isSolved(): boolean } }
            } } } }).__levelScene.scene.get('OverlayScene').data_.screen;
            return (scene.isSolved() || !scene.busy) && { moves: scene.moves, tiles: scene.tiles, goal: scene.goal, stage: scene.stage, stock: scene.stock };
        });
        const state = await ready.jsonValue();
        await ready.dispose();
        if (!state) throw new Error('Нет поля');
        if (state.stage !== stage) {
            stage++;
            expect(state.stage).toBe(stage);
            newAttempt = true;
        }
        if (newAttempt) {
            expectedMoves = STAGES[stage].moves;
            expect(state.moves).toBe(expectedMoves);
            expect(state.stock).toEqual(STAGES[stage].stock);
            if (process.env.SHOTS_DIR) await game.p.screenshot({path: process.env.SHOTS_DIR + '/frost-' + stage + '.png'});
            const used = stage;
            await press(game, `frost-${TOOLS[used]}`);
            if (used === 2) {
                await cell(0);
                await cell(state.tiles.findIndex((v,i) => i > 7 && v !== state.tiles[0]));
            } else await cell(used === 0 ? 17 : 24);
            newAttempt = false;
            continue;
        }
        expect(state.moves).toBe(expectedMoves);
        expect(state.stock).toEqual(STAGES[stage].stock.map((n, i) => i === stage ? n - 1 : n));
        if (complete(state.goal)) {
            if (stage === STAGES.length - 1) break;
            await press(game, 'frost-hint');
            continue;
        }
        if (state.moves === 0) {
            await press(game, 'frost-hint');
            newAttempt = true;
            continue;
        }
        expectedMoves--;
        for (const i of hint(state.tiles, state.goal.ice, state.goal)) await cell(i);
    }
    expect(stage).toBe(2);
    await game.overlayClosed();
    await game.settle();
}

export async function playSignals(game: Game) {
    await game.overlay();
    for (const i of [0, 2, 3, 4, 7, 8]) await press(game, `signal-${i}`);
    await game.overlayClosed();
    await game.settle();
}
