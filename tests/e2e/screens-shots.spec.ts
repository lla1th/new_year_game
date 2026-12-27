import { test } from '@playwright/test';
import { expectNoErrors, openGame, startNewGame } from './helpers';

/**
 * Обход всех экранов с новыми фонами T23: скриншоты в `test-results/screens/` + проверка отсутствия ошибок консоли.
 * Экраны открываются прямыми шагами сценария через отладочный хэндл сцены (`?debug=1`).
 */
const SHOTS: { name: string; level: string; screen?: string; flags?: string[] }[] = [
    { name: 'square', level: 'SQUARE', flags: ['SQUARE_REACHED'] },
    { name: 'square_tree', level: 'SQUARE', screen: 'tree', flags: ['SQUARE_REACHED'] },
    { name: 'square_bar', level: 'SQUARE', screen: 'bar', flags: ['SQUARE_REACHED', 'SQUARE_BAR_HEARD'] },
    { name: 'square_gate', level: 'SQUARE', screen: 'gate', flags: ['SQUARE_REACHED', 'DEDUCED'] },
    { name: 'square_sleigh', level: 'SQUARE', screen: 'sleigh', flags: ['SQUARE_REACHED'] },
    { name: 'tower', level: 'CHAPEL', screen: 'tower', flags: ['HOME_NOTEBOOK_GOT', 'CHAPEL_BRIEFED', 'TOWER_CABINET_OPEN', 'TOWER_LOUPE_GOT'] },
    { name: 'tower_episode', level: 'CHAPEL', screen: 'tower', flags: ['HOME_SPITZ_FREED', 'HOME_NOTEBOOK_GOT', 'CHAPEL_BRIEFED', 'TOWER_CABINET_OPEN', 'TOWER_LOUPE_GOT', 'CHAPEL_CAGED'] },
    { name: 'chapel', level: 'CHAPEL', screen: 'chapel', flags: ['HOME_NOTEBOOK_GOT', 'CHAPEL_BRIEFED', 'TOWER_CABINET_OPEN', 'TOWER_LOUPE_GOT'] },
    { name: 'station', level: 'STATION', flags: ['SQUARE_REACHED'] },
    { name: 'home_street', level: 'HOME', screen: 'street', flags: ['HOME_SPITZ_FREED', 'HOME_NOTEBOOK_GOT', 'TOWER_CABINET_OPEN', 'TOWER_LOUPE_GOT'] },
    { name: 'home_party', level: 'HOME', screen: 'party' },
];

test('экраны T23: открываются без ошибок, скриншоты', async ({ page }) => {
    test.setTimeout(280_000);
    const game = await openGame(page);
    await startNewGame(game);
    for (const s of SHOTS) {
        const steps = [...(s.flags ?? []).map(f => ({ setFlag: f })), { goto: { level: s.level, ...(s.screen ? { screen: s.screen } : {}) } }];
        await page.evaluate(st => { void (window as unknown as { __levelScene: { runScript(s: unknown[]): unknown } }).__levelScene.runScript(st); }, steps);
        await page.waitForFunction(([lv, sc]) => {
            const ls = (window as unknown as { __levelScene?: { currentLevel?: { levelId: string }; currentScreenId: string } }).__levelScene;
            return ls?.currentLevel?.levelId === lv && (!sc || ls.currentScreenId === sc);
        }, [s.level, s.screen ?? ''], { timeout: 30_000 });
        await page.waitForTimeout(1500);
        await page.locator('canvas').screenshot({ path: `test-results/screens/${s.name}.png` });
    }
    expectNoErrors(game.errors);
});
