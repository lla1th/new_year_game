import { expect, test, type Page } from '@playwright/test';
import { expectNoErrors, openGame } from './helpers';
import { GameStateModel } from '../../src/state/GameStateModel';
import { SAVE_KEY } from '../../src/state/SaveService';
import type { ClueId, FlagId } from '../../src/game/data/types';
import { TOPICS } from '../../src/puzzles/logic/case';
import { CASE_CLUES, CONNECTIONS, VERSIONS } from '../../src/puzzles/logic/expressBoard';
import { VISITS } from '../../src/puzzles/logic/visits';

/** Виды нового дела экспресса на ПК и телефоне. С SHOTS_DIR сохраняет снимки для просмотра. */
type Node = { name: string; list?: Node[]; getBounds?: () => { centerX: number; centerY: number } };
type Level = {
    openPuzzle(id: string): Promise<boolean>;
    scene: { get(key: string): { children: { list: Node[] } } };
};
const proof = TOPICS.map(q => q.flag);
const links = CONNECTIONS.map(e => e.flag);
const seen = CASE_CLUES.filter(c => c !== 'CLUE_SNOWFLAKE');

async function start(page: Page, screen: string, flags: FlagId[], clues: readonly ClueId[]) {
    const fixture = new GameStateModel();
    fixture.levelId = 'STATION';
    fixture.screenId = screen;
    for (const flag of ['TOWER_LOUPE_GOT', 'STATION_TURNSTILE_OPEN', 'EXPRESS_ENTERED', 'EXPRESS_LEKHA_BRIEFED', 'EXP_GROMOV_BOOK', ...flags] as FlagId[]) fixture.setFlag(flag);
    clues.forEach(c => fixture.addClue(c));
    await page.addInitScript(({ key, save }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    }, { key: SAVE_KEY, save: fixture.toSaveData() });
    const game = await openGame(page);
    await page.locator('[data-test=menu-continue]').click();
    await game.waitLevel('STATION', screen);
    const shot = async (name: string) => {
        if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${test.info().project.name}-${page.viewportSize()!.width}-${name}.png` });
    };
    const open = async (id: string) => {
        await page.evaluate(puzzle => { void (window as unknown as { __levelScene: Level }).__levelScene.openPuzzle(puzzle); }, id);
        await game.overlay();
    };
    const hit = async (name: string) => {
        const at = await page.evaluate(key => {
            const seek = (nodes: Node[]): Node | undefined => {
                for (const node of nodes) {
                    const found = node.name === key ? node : node.list && seek(node.list);
                    if (found) return found;
                }
            };
            const bounds = seek((window as unknown as { __levelScene: Level }).__levelScene.scene.get('OverlayScene').children.list)?.getBounds?.();
            return bounds && { x: bounds.centerX, y: bounds.centerY };
        }, name);
        expect(at, name).toBeTruthy();
        await game.click(at!.x, at!.y);
        await page.waitForTimeout(150);
    };
    return { game, shot, open, hit };
}

for (const phone of [false, true]) {
    test.describe(phone ? 'телефон' : 'ПК', () => {
        if (phone) test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

        test('доска: версия, обвинение и порядок визитов', async ({ page }) => {
            const { game, shot, open, hit } = await start(page, 'dining', [...links.slice(0, 7), ...proof], seen);
            await open('P-VERDICT');
            await shot('board-visits');
            await hit('verdict-visits');
            await hit('visits-card-fifa');
            await shot('visits-first');
            await hit('visits-card-fifa');
            for (const visit of VISITS) await hit(`visits-card-${visit}`);
            await shot('visits-full');
            await hit('visits-go');
            await expect.poll(async () => { await game.settle(); return (await game.state())?.flags; }, { timeout: 30_000 }).toContain('EXPRESS_VISITS_DONE');
            await page.waitForTimeout(400);
            await shot('board-frost');
            expectNoErrors(game.errors);
        });

        test('доска в начале, вопросы Фифе и коробка', async ({ page }) => {
            const { game, shot, open, hit } = await start(page, 'fifa', [VERSIONS[0].flag], [...seen, 'CLUE_HATBOX']);
            await shot('fifa-cabin');
            await open('P-ASK-FIFA');
            await shot('ask-early');
            await hit('overlay-close');
            await game.overlayClosed();
            await open('P-VERDICT');
            await shot('board-start');
            if (phone) {
                await hit('verdict-node-CLUE_SALT');
                await shot('board-accuse');
            }
            expectNoErrors(game.errors);
        });
    });
}

for (const found of [false, true]) {
    test(`купе Брюзгина: иней ${found ? 'найден' : 'не виден'}`, async ({ page }) => {
        const { game, shot } = await start(page, 'compartment', proof, found ? CASE_CLUES : seen);
        await shot(`bryuzgin-${found ? 'frozen' : 'plain'}`);
        expectNoErrors(game.errors);
    });
}

test('Фифа сама отдаёт звезду', async ({ page }) => {
    const { game, shot } = await start(page, 'dining', ['EXPRESS_VERDICT', 'EXPRESS_VERDICT_EXPLAINED', 'EXPRESS_BODY_MOVED', 'EXPRESS_BRYUZGIN_THAWED'],
        [...CASE_CLUES, 'CLUE_TWO_SPIRITS', 'CLUE_STAR_HAIR']);
    await page.evaluate(() => { void (window as unknown as { __levelScene: { runScript(s: unknown[]): Promise<void> } }).__levelScene.runScript([
        { walkTo: 'contact_fifa' }, { setFlag: 'EXPRESS_FIFA_STOOD' }, { anim: 'express_star_handover' }]); });
    await page.waitForFunction(() => (window as unknown as { __levelScene: { children: { list: { texture?: { key: string } }[] } } }).__levelScene
        .children.list.some(o => o.texture?.key === 'item_star'), null, { timeout: 15_000 });
    await shot('star-handover');
    await game.settle();
    await game.act(() => game.click(915, 700));
    expect(await game.inv()).toContain('ITEM_STAR');
    expect((await game.state())?.flags).toContain('EXPRESS_SOLVED');
    await shot('star-end');
    expectNoErrors(game.errors);
});
