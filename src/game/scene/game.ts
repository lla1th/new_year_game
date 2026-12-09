import type { ScriptContext } from '../script/ScriptRunner';
import type { Step } from '../script/types';
import { bus } from '../../events';
import type { Pt, ScreenGame } from './types';

/** API действий объектов сцены: обёртка над ScriptContext. Изменения состояния сами сообщают о прогрессе. */
export function makeScreenGame(ctx: ScriptContext, runSteps: (steps: Step[]) => Promise<void>): ScreenGame {
    const s = ctx.state;
    return {
        has: f => s.hasFlag(f),
        set: f => { s.setFlag(f); ctx.progress(); },
        clear: f => { s.clearFlag(f); ctx.progress(); },
        hasItem: i => s.hasItem(i),
        give: i => { s.addItem(i); ctx.progress(); },
        giveOnce: i => {
            if (s.hasItem(i)) return false;
            s.addItem(i); ctx.progress();
            return true;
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
        run: steps => runSteps(steps),
    };
}
