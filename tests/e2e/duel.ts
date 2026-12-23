import type { Page } from '@playwright/test';
import type { Game } from './helpers';
import { ACTIONS, createDuel, play, roundOf } from '../../src/puzzles/logic/duel';

/** «Ворчливая кружка» руками: выбор по примете, как внимательный игрок. */
export async function playDuel(game: Game, shot?: (name: string) => Promise<unknown>) {
    const p: Page = game.p;
    let s = createDuel();
    while (s.status === 'playing') {
        const { tell } = roundOf(s);
        const action = ({ polish: 'pour', sniff: 'drink', yawn: 'swap' } as const)[tell];
        // Кнопка «Выпить» выключена, пока идёт ответ на прошлую кружку.
        await p.waitForFunction(() => {
            const o = (window as any).__levelScene.scene.get('OverlayScene');   // eslint-disable-line @typescript-eslint/no-explicit-any
            const find = (list: any[]): any => { for (const c of list) { if (c.name === 'duel-drink') return c; const f = c.list && find(c.list); if (f) return f; } };   // eslint-disable-line @typescript-eslint/no-explicit-any
            return !!find(o.children.list)?.input?.enabled;
        }, null, { timeout: 30_000 });
        if (s.round < 3) await shot?.(`duel-${tell}`);
        await game.click(330 + ACTIONS.indexOf(action) * 420, 902);
        await p.waitForTimeout(600);
        if (s.round < 3) await shot?.(`duel-${tell}-${action}`);
        s = play(s, action).state;
    }
    await shot?.('duel-end');
    await game.overlayClosed();
}
