import type { Page } from '@playwright/test';
import type { Game } from './helpers';
import { canPlay, createDuel, cupAt, play, type Action, type Mood } from '../../src/puzzles/logic/duel';

/** Строки листа `duel_hmurych`, как в `DuelScreen`. */
const ROW: Record<Mood, number> = { away: 3, watch: 4, asleep: 5 };

/** «Ворчливая кружка» руками: дождаться нужной позы Хмурыча и нажать, как внимательный игрок. */
export async function playDuel(game: Game, shot?: (name: string) => Promise<unknown>) {
    const p: Page = game.p;
    let s = createDuel();
    while (s.status === 'playing') {
        const [action, mood]: [Action, Mood] = cupAt(s.round) > 1 && canPlay(s, 'swap') ? ['swap', 'asleep']
            : cupAt(s.round) > 1 && canPlay(s, 'pour') ? ['pour', 'away'] : ['drink', 'watch'];
        await p.waitForFunction(row => {
            const o = (window as any).__levelScene.scene.get('OverlayScene');   // eslint-disable-line @typescript-eslint/no-explicit-any
            const find = (list: any[], name: string): any => { for (const c of list) { if (c.name === name) return c; const f = c.list && find(c.list, name); if (f) return f; } };   // eslint-disable-line @typescript-eslint/no-explicit-any
            // Своя кружка недоступна, пока идёт ответ на прошлую кружку.
            return !!find(o.children.list, 'duel-drink')?.input?.enabled
                && Math.floor(Number(find(o.children.list, 'duel-hmurych')?.frame.name) / 4) === row;
        }, ROW[mood], { timeout: 40_000, polling: 100 });
        const targets = { drink: [960, 740], pour: [430, 680], swap: [1270, 665] } as const;
        const [x, y] = targets[action];
        await game.click(x, y);
        await p.waitForTimeout(500);
        if (s.round < 4) await shot?.(`duel-${s.round}-${action}`);
        s = play(s, action, mood).state;
        if (s.round === 2) { await p.waitForTimeout(2700); await shot?.('duel-choice'); }
    }
    await shot?.('duel-end');
    await game.overlayClosed();
}
