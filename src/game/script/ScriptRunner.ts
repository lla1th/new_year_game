import type { FlagId, LevelId, MoodId, NoteId, PuzzleId, SpeakerId } from '../data/types';
import type { TalkResult } from '../data/schemas';
import type { GameStateModel } from '../../state/GameStateModel';
import type { HotspotScript, Step } from './types';
import { conditionalSteps } from './selectSteps';
import { giveItem, makeScreenGame } from '../scene/game';
import type { Facing } from '../data/types';
import type { HighlightMode } from '../scene/types';
import { bus } from '../../events';

export interface ScriptContext {
    state: GameStateModel;
    say(speaker: SpeakerId, key: string, mood?: MoodId): Promise<void>;
    dialog(id: string): Promise<void>;
    anim(name: string): Promise<void>;
    sfx(name: string, pan?: -1 | 0 | 1): void;
    walkTo(point: string): Promise<void>;
    openPuzzle(id: PuzzleId): Promise<boolean>;      // true = solved
    goto(level: LevelId, screen?: string): Promise<void>;
    cutscene(name: string): Promise<void>;
    wait(ms: number): Promise<void>;
    checkpoint(): void;
    progress(): void;                                // tell HintSystem about progress
    openTalk(talkId: string): Promise<TalkResult>;         // меню разговоров; резолвится при закрытии меню
    chooseName(): Promise<void>;                     // экран выбора имени шпица; резолвится после выбора
    notebookArrive(): Promise<void>;                 // анимация появления Блокнота
    note(id: NoteId): Promise<void>;                 // записка «М.»; резолвится, когда игрок её закрыл
    /** Ходьба в произвольную точку (g.walkTo([x, y])). */ walkToXY?(p: { x: number; y: number }): Promise<void>;
    /** Повернуть Ксюшу (g.face). */ face?(dir: Facing): void;
    /** Постоянная подсветка объекта (g.highlight). */ highlight?(object: string, mode: HighlightMode, until?: FlagId): void;
    unhighlight?(object: string): void;
    /** Случайная реплика «не подходит» (g.wrongItem). */ wrongItem?(): Promise<void>;
}

export class ScriptRunner {
    constructor(private readonly ctx: ScriptContext) {}

    /**
     * Runs steps one after another; setFlag/giveItem/removeItem/givePart call ctx.progress().
     * `alive` (optional) is checked before every step: once it returns false (scene stopped, level changed)
     * the rest of the script is dropped.
     */
    async run(steps: Step[], alive: () => boolean = () => true): Promise<void> {
        for (const step of steps) {
            if (!alive()) return;
            await this.runStep(step, alive);
        }
    }

    /** First script for `hotspot` whose when/unless conditions match the current flags. */
    pickScript(list: HotspotScript[], hotspot: string): HotspotScript | undefined {
        const s = this.ctx.state;
        return list.find(h => h.hotspot === hotspot
            && (h.when === undefined || s.hasFlag(h.when))
            && (h.unless === undefined || !s.hasFlag(h.unless)));
    }

    private async runStep(step: Step, alive: () => boolean): Promise<void> {
        const c = this.ctx;
        if ('say' in step) return c.say(step.say, step.key, step.mood);
        if ('dialog' in step) return c.dialog(step.dialog);
        if ('giveItem' in step) { giveItem(c, step.giveItem); return; }
        if ('removeItem' in step) { c.state.removeItem(step.removeItem); c.progress(); return; }
        if ('givePart' in step) { c.state.addPart(step.givePart); c.progress(); return; }
        if ('removePart' in step) { c.state.removePart(step.removePart); c.progress(); return; }
        if ('setFlag' in step) { c.state.setFlag(step.setFlag); c.progress(); return; }
        if ('clearFlag' in step) { c.state.clearFlag(step.clearFlag); c.progress(); return; }
        if ('giveClue' in step) { if (c.state.addClue(step.giveClue)) { c.progress(); bus.emit('clue:new', { clueId: step.giveClue }); } return; }
        if ('note' in step) { c.state.addNote(step.note); return c.note(step.note); }
        if ('notebookArrive' in step) return c.notebookArrive();
        if ('anim' in step) return c.anim(step.anim);
        if ('sfx' in step) { c.sfx(step.sfx, step.pan); return; }
        if ('walkTo' in step) return c.walkTo(step.walkTo);
        if ('openPuzzle' in step) {
            const solved = await c.openPuzzle(step.openPuzzle);
            if (solved && step.onSolved) await this.run(step.onSolved, alive);
            return;
        }
        if ('run' in step) return step.run(makeScreenGame(c, steps => this.run(steps, alive), alive));
        if ('then' in step) return this.run(conditionalSteps(step, c.state), alive);
        if ('goto' in step) return c.goto(step.goto.level, step.goto.screen);
        if ('cutscene' in step) return c.cutscene(step.cutscene);
        if ('wait' in step) return c.wait(step.wait);
        if ('checkpoint' in step) { c.checkpoint(); return; }
        if ('chooseName' in step) return c.chooseName();
        if ('openTalk' in step) return c.openTalk(step.openTalk).then(() => {});
        const never: never = step;
        throw new Error(`unknown script step ${JSON.stringify(never)}`);
    }
}
