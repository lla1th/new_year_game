import type { ScriptContext } from '../script/ScriptRunner';
import type { Step } from '../script/types';
import { bus } from '../../events';
import type { GameStateModel } from '../../state/GameStateModel';
import { INVENTORY_SIZE, type ItemId } from '../data/types';
import type { Condition, Pt, ScreenGame } from './types';

/** Сцена остановлена или экран сменился: действие-функция обрывается на следующем вызове `g`. */
export class ScriptAbortedError extends Error {
    constructor() {
        super('script aborted');
        this.name = 'ScriptAbortedError';
    }
}

/** Чтение состояния после остановки безопасно; всё остальное — нет. */
const READS = new Set<keyof ScreenGame>(['hasSpace', 'has', 'hasItem', 'count', 'hasClue', 'hasNote', 'spitzName']);

export function giveItem(ctx: ScriptContext, itemId: ItemId): boolean {
    const added = ctx.state.addItem(itemId);
    if (added) {
        ctx.progress();
        bus.emit('item:arrive', { itemId });
    }
    return added;
}

/**
 * API действий объектов сцены: обёртка над ScriptContext. Изменения состояния сами сообщают о прогрессе.
 * `alive` — тот же признак, что у ScriptRunner.run: когда он ложен (игрок ушёл в меню, экран сменился),
 * любое действие бросает ScriptAbortedError, и остаток функции не меняет игру и не пишет сохранение.
 */
export function makeScreenGame(ctx: ScriptContext, runSteps: (steps: Step[]) => Promise<void>, alive: () => boolean = () => true): ScreenGame {
    const g = screenGame(ctx, runSteps);
    for (const key of Object.keys(g) as (keyof ScreenGame)[]) {
        if (READS.has(key)) continue;
        const fn = g[key] as (...args: unknown[]) => unknown;
        (g as unknown as Record<string, unknown>)[key] = (...args: unknown[]) => {
            if (!alive()) throw new ScriptAbortedError();
            return fn(...args);
        };
    }
    return g;
}

function screenGame(ctx: ScriptContext, runSteps: (steps: Step[]) => Promise<void>): ScreenGame {
    const s = ctx.state;
    return {
        has: f => s.hasFlag(f),
        set: f => { s.setFlag(f); ctx.progress(); },
        clear: f => { s.clearFlag(f); ctx.progress(); },
        hasItem: i => s.hasItem(i),
        hasSpace: () => new Set(s.inventory).size < INVENTORY_SIZE,
        give: i => { giveItem(ctx, i); },
        giveOnce: i => {
            if (s.hasItem(i)) return false;
            return giveItem(ctx, i);
        },
        take: i => { s.removeItem(i); ctx.progress(); },
        count: i => s.itemCount(i),
        hasClue: c => s.hasClue(c),
        clue: c => { if (s.addClue(c)) { ctx.progress(); bus.emit('clue:new', { clueId: c }); } },
        hasNote: n => s.notes.includes(n),
        spitzName: () => s.spitzName,
        say: (speaker, key, mood) => ctx.say(speaker, key, mood),
        dialog: id => ctx.dialog(id),
        walkTo: async (target: string | Pt) => {
            if (typeof target === 'string') return ctx.walkTo(target);
            if (ctx.walkToXY) return ctx.walkToXY({ x: target[0], y: target[1] });
            console.warn('[ScreenGame] walkTo([x, y]) недоступен в этом контексте');
        },
        face: d => { ctx.face?.(d); },
        play: name => ctx.anim(name),
        cutscene: name => ctx.cutscene(name),
        sfx: (name, pan) => ctx.sfx(name, pan),
        wait: ms => ctx.wait(ms),
        goto: (district, screen) => ctx.goto(district, screen),
        openPuzzle: id => ctx.openPuzzle(id),
        openTalk: id => ctx.openTalk(id),
        note: id => { s.addNote(id); return ctx.note(id); },
        checkpoint: () => ctx.checkpoint(),
        chooseName: () => ctx.chooseName(),
        notebookArrive: () => ctx.notebookArrive(),
        highlight: (object, mode, opts) => { ctx.highlight?.(object, mode, opts?.until); },
        unhighlight: object => { ctx.unhighlight?.(object); },
        wrongItem: () => ctx.wrongItem ? ctx.wrongItem() : ctx.say('ksyusha', 'common.wrongItem.1'),
        run: steps => runSteps(steps),
    };
}

const forbidden = (): never => { throw new Error('условие не должно менять игру: только чтение'); };

/** `g` только для чтения — для условий-функций (стрелка выхода, подсветка). */
export function readOnlyGame(state: GameStateModel): ScreenGame {
    return new Proxy({
        has: (f: never) => state.hasFlag(f), hasItem: (i: never) => state.hasItem(i), count: (i: never) => state.itemCount(i),
        hasClue: (c: never) => state.hasClue(c), hasNote: (n: never) => state.notes.includes(n), spitzName: () => state.spitzName,
    } as unknown as ScreenGame, { get: (t, k) => (k in t ? t[k as keyof ScreenGame] : forbidden) });
}

/** Значение условия по состоянию игры. */
export function evalCondition(c: Condition, state: GameStateModel): boolean {
    if (typeof c === 'function') return c(readOnlyGame(state));
    if (typeof c === 'string') return state.hasFlag(c);
    if ('not' in c) return !state.hasFlag(c.not);
    return state.hasItem(c.hasItem);
}
