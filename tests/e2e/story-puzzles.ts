import { expect, type Page } from '@playwright/test';
import type { Game } from './helpers';
import { solveSacks } from '../../src/puzzles/logic/sacks';
import { COOKIES, impostors, type HideState } from '../../src/puzzles/logic/hide';
import { FORKS, type Fork, type Side } from '../../src/puzzles/logic/tracks';

/* Прохождение новых загадок настоящими нажатиями (мышь или палец — решает `game.click`). */

interface Control { name: string; text?: string; visible?: boolean; list?: Control[]; getBounds?: () => { centerX: number; centerY: number } }

/** Центр элемента по имени, в координатах сцены 1920×1080. */
export async function control(p: Page, name: string): Promise<{ x: number; y: number; text?: string }> {
    const found = await p.evaluate(target => {
        const level = (window as unknown as { __levelScene: { scene: { get(k: string): { children: { list: Control[] } } } } }).__levelScene;
        const find = (list: Control[]): Control | undefined => {
            for (const o of list) {
                if (o.name === target) return o;
                const inner = o.list && find(o.list);
                if (inner) return inner;
            }
        };
        const o = find(level.scene.get('OverlayScene').children.list);
        const b = o?.getBounds?.();
        return b ? { x: b.centerX, y: b.centerY, text: o?.text } : null;
    }, name);
    if (!found) throw new Error(`Нет элемента «${name}»`);
    return found;
}

export async function press(game: Game, name: string) {
    const { x, y } = await control(game.p, name);
    await game.click(x, y);
}

/** Поле экрана загадки (состояние логики). */
export function field<T>(p: Page, name: string): Promise<T> {
    return p.evaluate(key => {
        const level = (window as unknown as { __levelScene: { scene: { get(k: string): { data_: { screen: Record<string, unknown> } } } } }).__levelScene;
        return JSON.parse(JSON.stringify(level.scene.get('OverlayScene').data_.screen[key]));
    }, name) as Promise<T>;
}

/** Две касания по каждому из двух сугробов тропы, затем её указатель. */
export async function chooseTrail(game: Game, side: Side) {
    const spots = await game.p.evaluate(want => {
        const level = (window as unknown as { __levelScene: { scene: { get(k: string): { data_: { screen: { spots: { side: string; x: number; y: number }[] } } } } } }).__levelScene;
        return level.scene.get('OverlayScene').data_.screen.spots.filter(s => s.side === want).map(({ x, y }) => ({ x, y }));
    }, side);
    for (const { x, y } of [spots[2], spots[4]]) { await game.click(x, y); await game.click(x, y); }
    await press(game, `tracks-go-${side}`);
}

export async function playTracks(game: Game, fork: Fork) {
    await game.overlay();
    await chooseTrail(game, FORKS[fork].answer);
    await game.overlayClosed();
}

export async function playSacks(game: Game) {
    await game.overlay();
    const { places } = await field<{ places: Parameters<typeof solveSacks>[0] }>(game.p, 'state');
    for (const { from, to } of solveSacks(places)) {
        await press(game, `sacks-place-${from}`);
        await press(game, `sacks-place-${to}`);
    }
    await expect.poll(async () => (await field<{ solved: boolean }>(game.p, 'state')).solved).toBe(true);
    await game.overlayClosed();
}

/** Спрашивает Кондитера и убирает лишних, пока не останутся двое; последнего выбора не делает. */
export async function narrowCookies(game: Game) {
    for (let clue = 0; clue < 4; clue++) {
        await press(game, 'hide-ask');
        const state = await field<HideState>(game.p, 'state');
        expect(state.asked).toBe(clue + 1);
        for (const i of impostors(state)) await press(game, `hide-${i}`);
    }
    const { removed } = await field<HideState>(game.p, 'state');
    return COOKIES.map((_, i) => i).filter(i => !removed.includes(i));
}

export async function playHide(game: Game) {
    await game.overlay();
    const pair = await narrowCookies(game);
    expect(pair).toHaveLength(2);
    await press(game, `hide-${pair[1]}`);
    await game.overlayClosed();
}
