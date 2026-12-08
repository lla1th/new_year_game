import { test, expect, type Page } from '@playwright/test';
import { expectNoErrors, hotspotCenter, mapPoint, openGame } from './helpers';
import { playCage, toCage, turnDone } from './episode';
import { SAVE_KEY } from '../../src/state/SaveService';
import type { SaveData } from '../../src/state/GameStateModel';
import type { LevelScene } from '../../src/game/scenes/LevelScene';

type DebugWindow = { __levelScene: LevelScene };

const cageCheckpoint = (page: Page) => page.evaluate(key => {
    const saved = JSON.parse(localStorage.getItem(key)!) as SaveData;
    return {
        done: saved.flags.CAGE_DONE === true,
        clues: saved.clues.filter(clue => clue === 'CLUE_CAGE'),
    };
}, SAVE_KEY);

const cageVisuals = (page: Page) => page.evaluate(() => {
    const scene = (window as unknown as DebugWindow).__levelScene;
    const { visible, x, y } = scene.ksyusha;
    const open = scene.getSprite('cage_open')!;
    return { visible, x, y, open: open.visible && open.alpha === 1, closed: scene.getSprite('cage_front')!.visible };
});

async function reloadTower(page: Page) {
    await page.reload();
    await page.click('[data-test=menu-continue]');
    await page.waitForFunction(() => (window as unknown as DebugWindow).__levelScene?.currentScreenId === 'tower', null, { timeout: 60_000 });
}

test('шпиц ходит по башне и освобождает Ксюшу кликами по предметам', async ({ page }) => {
    test.setTimeout(420_000);
    const game = await openGame(page);
    await toCage(game);
    const target = { x: 1460, y: 980 };
    await game.click(1600, 975);
    await game.click(target.x, target.y);
    await page.waitForFunction(({ x, y }) => {
        const scene = (window as unknown as { __levelScene: { spitz: { x: number; y: number } } }).__levelScene;
        return Math.hypot(scene.spitz.x - x, scene.spitz.y - y) < 3;
    }, target);
    await playCage(game);
    expect(await game.settle()).toBe('overlay'); // P-DEDUCE после завершения и реплик
    await expect(page.locator('[data-test=spitz-bar]')).toHaveCount(0);
    expect(await cageCheckpoint(page)).toEqual({ done: true, clues: ['CLUE_CAGE'] });
    expect(await cageVisuals(page)).toMatchObject({
        ...mapPoint('tower_mechanism', 'cage_exit'), visible: true, open: true, closed: false,
    });

    await reloadTower(page);
    await game.waitLevel('CHAPEL', 'tower');
    await expect(page.locator('[data-test=spitz-bar]')).toHaveCount(0);
    expect(await cageVisuals(page)).toMatchObject({ visible: true, open: true, closed: false });
    await game.click(...hotspotCenter('tower_mechanism', 'cage_open'));
    await expect(page.locator('[data-test=dialog]')).toContainText('Золотая клетка', { timeout: 30_000 });
    await game.settle();
    await game.click(...hotspotCenter('tower_mechanism', 'to_chapel'));
    await game.waitLevel('CHAPEL', 'chapel');
    expect(await game.act(() => game.click(...hotspotCenter('chapel', 'snail')))).toBe('overlay');
    expect(await cageCheckpoint(page)).toEqual({ done: true, clues: ['CLUE_CAGE'] });
    expectNoErrors(game.errors);
});

test('перезагрузка до контрольной точки возвращает клетку и ящик, пропуск завершает освобождение', async ({ page }) => {
    test.setTimeout(300_000);
    const game = await openGame(page);
    await toCage(game);
    const episodePositions = () => page.evaluate(() => {
        const scene = (window as unknown as DebugWindow).__levelScene;
        return ['box_l', 'cage_front', 'cage_back', 'tik_cage', 'tak_cage', 'stopper'].map(name => {
            const { x, y, visible } = scene.getSprite(name)!;
            return { x, y, visible };
        });
    });
    const start = await episodePositions();
    expect(await page.evaluate(key => {
        const saved = JSON.parse(localStorage.getItem(key)!) as SaveData;
        return saved.flags.CHAPEL_CAGE_INTRO_SEEN;
    }, SAVE_KEY)).toBe(true);
    await game.click(...hotspotCenter('tower_mechanism', 'cage_latch'));
    await turnDone(page);
    await game.click(...hotspotCenter('tower_mechanism', 'box_step'));
    await turnDone(page);
    expect(await episodePositions()).not.toEqual(start);
    await page.click('[data-test=spitz-skip]');
    await expect.poll(() => page.evaluate(() =>
        (window as unknown as DebugWindow).__levelScene.getSprite('ksyusha_caged')!.texture.key,
    )).toBe('ksyusha_use');
    expect(await cageCheckpoint(page)).toEqual({ done: false, clues: [] });
    await reloadTower(page);
    await page.locator('[data-test=spitz-bar]').waitFor({ timeout: 60_000 });
    expect(await episodePositions()).toEqual(start);
    expect(await cageVisuals(page)).toMatchObject({ visible: false, open: false, closed: true });
    expect(await cageCheckpoint(page)).toEqual({ done: false, clues: [] });

    await page.click('[data-test=spitz-skip]');
    expect(await game.settle()).toBe('overlay');
    await expect(page.locator('[data-test=spitz-bar]')).toHaveCount(0);
    expect(await cageVisuals(page)).toMatchObject({ visible: true, open: true, closed: false });
    expect(await cageCheckpoint(page)).toEqual({ done: true, clues: ['CLUE_CAGE'] });
    expectNoErrors(game.errors);
});
