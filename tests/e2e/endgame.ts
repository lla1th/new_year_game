import { expect } from '@playwright/test';
import { expectNoErrors, hotspotCenter, startNewGame, type Game } from './helpers';
import { fire, lines, playCage, waitTowerEpisode } from './episode';

/**
 * Финальная часть как игрок: клетка за шпица → озарение → (ворота — через debug, они покрыты юнит-тестами) → лес → пещера →
 * башня → праздник на площади → окно Курьера. Экспресс пропущен debug-флагами: он покрыт отдельным прогоном.
 */
export async function playEndgame(game: Game) {
    const { p } = game;
    await startNewGame(game);
    await fire(p, [
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'TOWER_CABINET_OPEN' },
        { setFlag: 'SQUARE_REACHED' }, { setFlag: 'SLEIGH_MOVED' }, { setFlag: 'FACTORY_DONE' }, { setFlag: 'EXPRESS_SOLVED' }, { setFlag: 'SVETA_THAWED' }, { setFlag: 'SQUARE_STAR_LIT' },
        { giveItem: 'ITEM_LOUPE' },
        { giveClue: 'CLUE_CAT_HAT' }, { giveClue: 'CLUE_FUR' }, { giveClue: 'CLUE_PAWS' }, { giveClue: 'CLUE_SVETA' }, { giveClue: 'CLUE_TWO_SPIRITS' },
        { goto: { level: 'CHAPEL' } },
    ]);
    await game.waitLevel('CHAPEL', 'chapel');

    // Клетка: Улитка → эпизод за шпица.
    await game.click(...hotspotCenter('chapel', 'snail'));
    await waitTowerEpisode(p);   // клетка падает на втором этаже башни
    for (let i = 0; i < 100 && !(await p.locator('[data-test=spitz-bar]').count()); i++) await lines(p, 300);
    await playCage(game);
    await p.waitForFunction(() => (window as unknown as { __levelScene: { registryState(): { flags: Record<string, boolean> } } }).__levelScene.registryState().flags.CAGE_DONE, null, { timeout: 60_000 });

    // Озарение: «кошка» (2 улики), «в лес» (2 улики), «нет дверей» (У6). Карточки — по порядку найденных улик.
    for (let i = 0; i < 40 && (await game.settle(15_000)) !== 'overlay'; i++) { /* реплики после освобождения */ }
    const card = (i: number) => game.click(i % 2 === 0 ? 660 : 1260, 330 + Math.floor(i / 2) * 64);
    const answer = async (word: number, cards: number[]) => {
        await game.click([620, 960, 1300][word], 250);
        for (const c of cards) await card(c);
        await game.click(960, 840);
        await lines(p, 700);
    };
    await answer(1, [0, 1]);   // CAT_HAT + FUR
    await answer(1, [3, 4]);   // SVETA + TWO_SPIRITS
    await answer(1, [5]);      // CAGE
    await game.overlayClosed();
    await game.settle();
    expect((await game.state())?.flags).toContain('DEDUCED');

    // Ворота (сцена с совой покрыта юнит-тестами) → лес: зов и три верные дороги.
    await fire(p, [{ setFlag: 'GATES_OPEN' }, { goto: { level: 'FOREST' } }]);
    await game.waitLevel('FOREST', 'path');
    for (const road of ['path_right', 'path_left', 'path_ahead'] as const) {
        await game.act(() => game.click(...hotspotCenter('forest_path', 'call')));   // позвать
        await game.act(() => game.click(...hotspotCenter('forest_path', road)));      // верная дорога
        if (road !== 'path_ahead') await game.waitLevel('FOREST', 'path');
    }
    expect((await game.state())?.flags).toContain('CAVE_FOUND');

    // Пещера: взять Василису на руки → детали → башня (механизм) → полночь → праздник на площади.
    await game.act(() => game.click(...hotspotCenter('forest_path', 'to_cave')));
    await game.waitLevel('CAVE');
    await game.act(() => game.click(...hotspotCenter('cave_inside', 'vasilisa')));
    await game.waitLevel('SQUARE');
    expect((await game.state())?.flags).toEqual(expect.arrayContaining(['CAVE_DONE', 'MIDNIGHT', 'MIDNIGHT_SQUARE']));

    // Окно Курьера: «домой» и «в полночь» уже выбраны.
    for (let i = 0; i < 40 && (await game.settle(15_000)) !== 'overlay'; i++) { /* записка М5, диалоги */ }
    await game.click(960, 645);   // «Вызвать»: центр окна (y 500) + 145, см. CourierScreen
    for (let i = 0; i < 60 && !((await game.state())?.flags ?? []).includes('GAME_COMPLETED'); i++) await lines(p, 500);   // «Курьер спешит», финальная сцена
    expect((await game.state())?.flags).toContain('GAME_COMPLETED');
    expectNoErrors(game.errors);
}

