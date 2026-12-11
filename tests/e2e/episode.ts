import type { Page } from '@playwright/test';
import { hotspotCenter, startNewGame, type Game } from './helpers';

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
    const skipVideo = p.locator('[data-test=video-skip]');
    while (!(await inTower())) {   // реплики Улитки перед клеткой прокликиваем, как это делал settle()
        if (Date.now() - t0 > 180_000) throw new Error('башня с клеткой не открылась');
        if (await skipVideo.count()) await skipVideo.click().catch(() => {});   // ролик cage_trap: пропуск только кнопкой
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

/** Игра до клетки: флаги через ?debug, затем Улитка → ролик «План Тика и Така» → эпизод за шпица. */
export async function toCage(game: Game) {
    await startNewGame(game);
    await fire(game.p, [
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'TOWER_CABINET_OPEN' },
        { setFlag: 'SQUARE_REACHED' }, { setFlag: 'EXPRESS_SOLVED' }, { setFlag: 'SVETA_THAWED' }, { setFlag: 'TOWER_LOUPE_GOT' },
        { giveClue: 'CLUE_CAT_HAT' }, { giveClue: 'CLUE_FUR' }, { giveClue: 'CLUE_PAWS' }, { giveClue: 'CLUE_SVETA' }, { giveClue: 'CLUE_TWO_SPIRITS' },
        { goto: { level: 'CHAPEL' } },
    ]);
    await game.waitLevel('CHAPEL', 'chapel');
    await game.click(...hotspotCenter('chapel', 'snail'));      // Улитка → клетка падает в башне
    await waitTowerEpisode(game.p);
    for (let i = 0; i < 100 && !(await game.p.locator('[data-test=spitz-bar]').count()); i++) await lines(game.p, 300);
    await game.p.locator('[data-test=spitz-bar]').waitFor({ timeout: 30_000 });
}


/** Проходит эпизод кликами по предметам башни. */
export async function playCage(game: Game) {
    for (const hotspot of ['cage_latch', 'box_step', 'box_climb', 'twins', 'stopper']) {
        await game.click(...hotspotCenter('tower_mechanism', hotspot));
        if (hotspot === 'stopper') await repeatEcho(game);
        await turnDone(game.p);
    }
}

export async function repeatEcho(game: Game) {
    await game.overlay();
    const sequence = await game.p.waitForFunction(() => {
        const level = (window as unknown as { __levelScene: { scene: { get(k: string): {
            data_: { screen: { showing: boolean; sequence: number[] } }
        } } } }).__levelScene;
        const screen = level.scene.get('OverlayScene').data_.screen;
        return !screen.showing && screen.sequence;
    });
    const steps = await sequence.jsonValue();
    if (!steps) throw new Error('Нет последовательности');
    for (const i of steps) await game.click(960 + (i - 1) * 320, 521);
    await game.p.waitForFunction(() => !(window as unknown as { __levelScene: { scene: { isActive(k: string): boolean } } }).__levelScene.scene.isActive('OverlayScene'));
}
