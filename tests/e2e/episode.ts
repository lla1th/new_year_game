import type { Page } from '@playwright/test';
import { hotspotCenter, mapPoint, startNewGame, type Game } from './helpers';
import { BOXES_START, push, solvePushes, type BoxesState } from '../../src/puzzles/logic/cage';
import { clickOffsetFor } from '../../src/game/scenes/SpitzEpisode';

export const fire = (p: Page, steps: unknown[]) => p.evaluate(s => { void (window as unknown as { __levelScene: { runScript(s: unknown[]): Promise<void> } }).__levelScene.runScript(s); }, steps);

/** Эпизод держит сцену «занятой», поэтому game.settle() не годится: просто прокликиваем реплики, пока они идут. */
export async function lines(p: Page, quietMs = 900) {
    let quiet = 0;
    const t0 = Date.now();
    while (quiet < quietMs && Date.now() - t0 < 60_000) {
        const d = p.locator('[data-test=dialog]');
        if (await d.count()) { quiet = 0; await d.click({ force: true, timeout: 1000 }).catch(() => {}); await p.waitForTimeout(150); continue; }
        await p.waitForTimeout(150);
        quiet += 150;
    }
}

/**
 * Башня с клеткой: эпизод за шпица держит сцену занятой, пока Ксюша в клетке, поэтому `game.waitLevel` (он ждёт
 * свободную сцену) здесь не годится — ждём только смены экрана, дальше реплики прокликивает `lines`.
 */
export async function waitTowerEpisode(p: Page) {
    const inTower = () => p.evaluate(() => {
        const s = (window as unknown as { __levelScene?: { currentLevel?: { levelId: string }; currentScreenId: string; ksyusha?: unknown } }).__levelScene;
        return s?.currentLevel?.levelId === 'CHAPEL' && s.currentScreenId === 'tower' && !!s.ksyusha;
    });
    const t0 = Date.now();
    while (!(await inTower())) {   // реплики Улитки перед клеткой прокликиваем, как это делал settle()
        if (Date.now() - t0 > 180_000) throw new Error('башня с клеткой не открылась');
        await lines(p, 300);
    }
}

/** Ждём, пока эпизод закончит ход (анимации и реплики): клики во время хода игнорируются. */
export async function turnDone(p: Page) {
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
export async function toCage(game: Game) {
    await startNewGame(game);
    await fire(game.p, [
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'TOWER_CABINET_OPEN' },
        { setFlag: 'SQUARE_REACHED' }, { setFlag: 'EXPRESS_SOLVED' }, { setFlag: 'SVETA_THAWED' }, { giveItem: 'ITEM_LOUPE' },
        { giveClue: 'CLUE_CAT_HAT' }, { giveClue: 'CLUE_FUR' }, { giveClue: 'CLUE_PAWS' }, { giveClue: 'CLUE_SVETA' }, { giveClue: 'CLUE_TWO_SPIRITS' },
        { goto: { level: 'CHAPEL' } },
    ]);
    await game.waitLevel('CHAPEL', 'chapel');
    await game.click(...hotspotCenter('chapel', 'snail'));      // Улитка → клетка падает в башне
    await waitTowerEpisode(game.p);
    for (let i = 0; i < 100 && !(await game.p.locator('[data-test=spitz-bar]').count()); i++) await lines(game.p, 300);
    await game.p.locator('[data-test=spitz-bar]').waitFor({ timeout: 30_000 });
}


/** Проходит эпизод за шпица мышью до освобождения Ксюши. */
/** Клетка пола башни, где идёт эпизод (точки `box_r<ряд>_c<колонка>` карты tower_mechanism). */
export const towerCell = (row: number, col: number) => mapPoint('tower_mechanism', `box_r${row}_c${col}`);

export async function playCage(game: Game) {
    const { p } = game;
    await game.click(...hotspotCenter('tower_mechanism', 'cage'));   // клетка → нюх
    await turnDone(p);
    let state: BoxesState = BOXES_START;
    for (const m of solvePushes(BOXES_START)) {
        const c = towerCell(state.boxes[m.box].row, state.boxes[m.box].col);
        const off = clickOffsetFor(m.dir);
        await game.click(c.x + off.x, c.y + off.y);
        await p.waitForTimeout(100);
        await turnDone(p);
        state = push(state, m.box, m.dir);
    }
    const top = towerCell(0, 5);
    await game.click(top.x, top.y);                    // клик по лесенке — залезть
    await turnDone(p);
    await p.locator('[data-test=spitz-bark]').click();   // «Гав!» наверху, в глаза
    await turnDone(p);
    await game.click(...hotspotCenter('tower_mechanism', 'stopper'));   // стопор
    await turnDone(p);
}
