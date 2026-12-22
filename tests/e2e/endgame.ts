import { expect } from '@playwright/test';
import { expectNoErrors, hotspotCenter, startNewGame, type Game } from './helpers';
import { fire, lines, playCage, repeatEcho, waitTowerEpisode } from './episode';

interface OverlayControl {
    name: string;
    list?: OverlayControl[];
    getBounds?: () => { centerX: number; centerY: number };
}

async function clickDeductionControl(game: Game, name: string) {
    const handle = await game.p.waitForFunction(control => {
        const { __levelScene } = window as unknown as {
            __levelScene: { scene: { get(key: string): { children: { list: OverlayControl[] } } } };
        };
        const find = (objects: OverlayControl[]): OverlayControl | undefined => {
            for (const object of objects) {
                if (object.name === control) return object;
                const child = object.list && find(object.list);
                if (child) return child;
            }
        };
        const bounds = find(__levelScene.scene.get('OverlayScene').children.list)?.getBounds?.();
        return bounds && { x: bounds.centerX, y: bounds.centerY };
    }, name);
    const target = await handle.jsonValue();
    await handle.dispose();
    if (!target) throw new Error(`Missing deduction control ${name}`);
    await game.click(target.x, target.y);
}

/**
 * Финальная часть как игрок: клетка за шпица → озарение → (ворота — через debug, они покрыты юнит-тестами) → лес → пещера →
 * башня → праздник на площади → титры и обратный билет. Расследование в экспрессе покрыто отдельным прогоном.
 */
export async function playEndgame(game: Game) {
    const { p } = game;
    await startNewGame(game);
    await fire(p, [
        { setFlag: 'HOME_SPITZ_FREED' }, { setFlag: 'HOME_NAME_CHOSEN' }, { setFlag: 'HOME_NOTEBOOK_GOT' }, { setFlag: 'HOME_LEFT' }, { setFlag: 'CHAPEL_BRIEFED' }, { setFlag: 'TOWER_CABINET_OPEN' },
        { setFlag: 'SQUARE_REACHED' }, { setFlag: 'SLEIGH_MOVED' }, { setFlag: 'FACTORY_DONE' }, { setFlag: 'EXPRESS_SOLVED' }, { setFlag: 'SVETA_THAWED' }, { setFlag: 'SQUARE_STAR_LIT' },
        { setFlag: 'TOWER_LOUPE_GOT' },
        { giveClue: 'CLUE_CAT_HAT' }, { giveClue: 'CLUE_PAWS' }, { giveClue: 'CLUE_SVETA' }, { giveClue: 'CLUE_TWO_SPIRITS' },
        { goto: { level: 'CHAPEL' } },
    ]);
    await game.waitLevel('CHAPEL', 'chapel');

    // Клетка: Улитка → эпизод за шпица.
    await game.click(...hotspotCenter('chapel', 'snail'));
    await waitTowerEpisode(p);   // клетка падает на втором этаже башни
    for (let i = 0; i < 100 && !(await p.locator('[data-test=spitz-bar]').count()); i++) await lines(p, 300);
    await playCage(game);
    await p.waitForFunction(() => (window as unknown as { __levelScene: { registryState(): { flags: Record<string, boolean> } } }).__levelScene.registryState().flags.CAGE_DONE, null, { timeout: 60_000 });

    // Улики связываются по времени и личности. На этом маршруте шерсть не собирали.
    for (let i = 0; i < 40 && (await game.settle(15_000)) !== 'overlay'; i++) { /* реплики после освобождения */ }
    await clickDeductionControl(game, 'deduce-witness-platform');
    await clickDeductionControl(game, 'deduce-witness-window');
    await clickDeductionControl(game, 'deduce-go');
    await clickDeductionControl(game, 'deduce-card-CLUE_PAWS');
    await clickDeductionControl(game, 'deduce-card-CLUE_CAT_HAT');
    await clickDeductionControl(game, 'deduce-go');
    for (const i of [2,3,0]) await clickDeductionControl(game, 'deduce-place-' + i);
    await clickDeductionControl(game, 'deduce-go');
    await game.overlayClosed();
    await game.settle();
    expect((await game.state())?.flags).toContain('DEDUCED');

    // Ворота (сцена с совой покрыта юнит-тестами) → лес: зов и три верные дороги.
    await fire(p, [{ setFlag: 'GATES_OPEN' }, { goto: { level: 'FOREST' } }]);
    await game.waitLevel('FOREST', 'path');
    for (const road of ['path_right', 'path_left', 'path_ahead'] as const) {
        await game.act(() => game.click(...hotspotCenter('forest_path', 'call')));   // позвать
        await repeatEcho(game);
        await game.settle();
        // Верная дорога. Тень на первой развилке может перехватить клик своей сценкой: тогда идём ещё раз.
        const passed = async () => {
            const flags = (await game.state())?.flags ?? [];
            return flags.includes(road === 'path_right' ? 'FOREST_FORK_1' : road === 'path_left' ? 'FOREST_FORK_2' : 'CAVE_FOUND');
        };
        for (let i = 0; i < 3 && !(await passed()); i++) await game.act(() => game.click(...hotspotCenter('forest_path', road)));
        expect(await passed()).toBe(true);
        if (road !== 'path_ahead') await game.waitLevel('FOREST', 'path');
    }
    expect((await game.state())?.flags).toContain('CAVE_FOUND');

    // Пещера: взять Василису на руки → детали → башня (механизм) → полночь → праздник на площади.
    await game.act(() => game.click(...hotspotCenter('forest_path', 'to_cave')));
    await game.waitLevel('CAVE');
    await game.act(() => game.click(...hotspotCenter('cave_inside', 'vasilisa')));
    await game.waitLevel('CHAPEL', 'tower');
    expect((await game.state())?.flags).not.toContain('MIDNIGHT');
    await game.act(() => game.click(...hotspotCenter('tower_mechanism', 'mechanism')));
    await game.waitLevel('HOME', 'party');
    expect((await game.state())?.flags).toEqual(expect.arrayContaining(['CAVE_DONE', 'MIDNIGHT', 'MIDNIGHT_SQUARE', 'GAME_COMPLETED']));

    await p.locator('[data-test=ending-card] img').click();
    await p.locator('[data-test=ending-next]').click();
    const credits = p.locator('[data-test=credits]');
    await expect(credits).toBeVisible();
    await expect(p.locator('[data-test=post-credits]')).toHaveCount(0);
    await credits.locator('button').click();
    const ticket = p.locator('[data-test=return-ticket]');
    await expect(ticket).toBeVisible({ timeout: 25_000 });   // ролик отправления 12 с
    await expect(ticket).toContainText('Ксюша');
    await expect(ticket).toContainText('Обратный');
    await expect(p.locator('[data-test=menu-start]')).toBeVisible({ timeout: 20_000 });
    expectNoErrors(game.errors);
}

