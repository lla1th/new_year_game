import type { GameObjects } from 'phaser';
import { bus } from '../../events';
import { CAGE_START, cageAct, gridPoint, staircase, type BoxId, type Cell, type CageAct, type CageState, type Dir } from '../../puzzles/logic/cage';
import { hitTestHotspots } from '../systems/hotspots';
import { gameState } from '../../state/gameState';
import type { Vec2 } from '../nav/geometry';
import type { LevelScene } from './LevelScene';

const BOX_HALF_W = 58;       // половина клетки сетки: попадание клика в коробку
const BOX_HALF_H = 36;
const WALK_MS_PER_PX = 2.2;
const PUSH_MS = 320;
const BOX_IDS: readonly BoxId[] = ['s', 'm', 'l'];

/** Куда кликнуть на коробке, чтобы толкнуть её в направлении `dir` (клик по стороне = шпиц встаёт с этой стороны). */
export function clickOffsetFor (dir: Dir): Vec2 {
    switch (dir) {
        case 'right': return { x: -40, y: 0 };
        case 'left': return { x: 40, y: 0 };
        case 'front': return { x: 0, y: -22 };
        case 'back': return { x: 0, y: 22 };
    }
}

/** Направление толчка по точке клика на коробке (обратное `clickOffsetFor`). */
export function pushDirFromClick (box: Vec2, click: Vec2): Dir {
    const dx = (click.x - box.x) / BOX_HALF_W;
    const dy = (click.y - box.y) / BOX_HALF_H;
    if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'right' : 'left';
    return dy < 0 ? 'front' : 'back';
}

/**
 * Эпизод «играем за шпица» (спека §5): режим сцены Часовни, который заменяет окно головоломки.
 * Логика — чистый `cage.ts`; здесь только ввод, анимации и реплики. `run()` резолвится `true`, когда Ксюша свободна.
 */
export class SpitzEpisode {
    private state: CageState = CAGE_START;
    private busy = false;
    private offs: (() => void)[] = [];
    private done: ((solved: boolean) => void) | null = null;
    private hidden: GameObjects.Sprite[] = [];

    constructor (private readonly scene: LevelScene) {}

    run (): Promise<boolean>
    {
        const s = this.scene;
        this.state = CAGE_START;
        return new Promise(resolve => {
            this.done = resolve;
            s.setKsyushaHidden(true);
            for (const name of ['tik', 'tak']) {
                const spr = s.getSprite(name);
                if (spr?.visible) { spr.setVisible(false); this.hidden.push(spr); }
            }
            const start = this.pos(this.state.boxes.spitz);
            s.showSpitz(start);
            this.layoutBoxes();
            this.offs.push(
                bus.on('spitz:bark', () => { void this.act({ t: 'bark' }); }),
                bus.on('spitz:reset', () => { void this.reset(); }),
                bus.on('spitz:skip', () => { void this.skip(); }),
            );
            this.emitMode();
        });
    }

    private emitMode (): void
    {
        const moved = BOX_IDS.some(id => {
            const now = this.state.boxes.boxes[id], start = CAGE_START.boxes.boxes[id];
            return now.row !== start.row || now.col !== start.col;
        });
        bus.emit('spitz:mode', { on: this.done !== null, canReset: moved && !this.state.free });
    }

    private pos (c: Cell): Vec2 { return this.scene.map.points[`box_r${c.row}_c${c.col}`] ?? gridPoint(c.row, c.col); }

    private layoutBoxes (): void
    {
        for (const id of BOX_IDS) {
            const spr = this.scene.getSprite(`box_${id}`);
            const p = this.pos(this.state.boxes.boxes[id]);
            spr?.setPosition(p.x, p.y).setDepth(p.y);
        }
    }

    /** Клик по сцене (мировые координаты). */
    async onClick (pt: Vec2): Promise<void>
    {
        if (this.busy || !this.done || this.state.free) return;
        // коробка?
        for (const id of BOX_IDS) {
            const c = this.pos(this.state.boxes.boxes[id]);
            if (Math.abs(pt.x - c.x) <= BOX_HALF_W && Math.abs(pt.y - c.y) <= BOX_HALF_H) { await this.onBox(id, pt, c); return; }
        }
        const h = hitTestHotspots(this.scene.map.hotspots, pt, f => gameState.hasFlag(f));
        if (h?.id === 'cage') { await this.act({ t: 'sniff' }); return; }
        if (h?.id === 'stopper') { await this.act({ t: 'pull' }); return; }
        // пол: ближайшая клетка сетки
        let best: Cell | null = null, bestD = 90;
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
            const p = this.pos({ row: r as Cell['row'], col: c });
            const d = Math.hypot(p.x - pt.x, p.y - pt.y);
            if (d < bestD) { bestD = d; best = { row: r as Cell['row'], col: c }; }
        }
        if (best) await this.act({ t: 'move', to: best });
    }

    private async onBox (id: BoxId, click: Vec2, center: Vec2): Promise<void>
    {
        const cell = this.state.boxes.boxes[id];
        // Лесенка стоит у клетки (ряд 0, колонки 3–5): клик по ней — залезть; иначе — толкнуть.
        if (cell.row === 0 && staircase(this.state.boxes) !== 'none') { await this.act({ t: 'climb' }); return; }
        await this.act({ t: 'push', box: id, dir: pushDirFromClick(center, click) });
    }

    private async reset (): Promise<void>
    {
        if (this.busy || !this.done) return;
        await this.act({ t: 'reset' });
    }

    /** Пропуск эпизода: Ксюша сразу свободна (на случай, если лесенку не собрать). */
    private async skip (): Promise<void>
    {
        if (this.busy || !this.done || this.state.free) return;
        this.busy = true;
        try {
            this.state = { ...this.state, ticTacGone: true, stopperOut: true, free: true };
            const stopper = this.scene.getSprite('stopper');
            if (stopper) stopper.setVisible(false);
            await this.finish();
        } finally {
            this.busy = false;
        }
    }

    /** Применяет ход к логике, показывает анимацию и реплики. */
    private async act (a: CageAct): Promise<void>
    {
        if (this.busy) return;
        this.busy = true;
        try {
            const before = this.state;
            const res = cageAct(before, a);
            this.state = res.state;
            if (res.state === before && res.lines.length === 0) return;
            await this.animate(before, res.state, a);
            for (const l of res.lines) await this.scene.say(l.speaker, l.key);
            if (res.state.free) { await this.finish(); return; }
        } finally {
            this.busy = false;
            this.emitMode();
        }
    }

    private tween (target: object, props: Record<string, number>, duration: number): Promise<void>
    {
        return new Promise(resolve => this.scene.tweens.add({ targets: target, ...props, duration, ease: 'Sine.easeInOut', onComplete: () => resolve() }));
    }

    private async walk (to: Vec2): Promise<void>
    {
        const sp = this.scene.spitz;
        if (!sp) return;
        const d = Math.hypot(sp.x - to.x, sp.y - to.y);
        if (d < 1) return;
        sp.setFlipX(to.x < sp.x);
        await this.tween(sp, { x: to.x, y: to.y }, Math.max(120, d * WALK_MS_PER_PX));
        sp.setDepth(sp.y);
    }

    private async animate (before: CageState, after: CageState, a: CageAct): Promise<void>
    {
        const sp = this.scene.spitz;
        switch (a.t) {
            case 'move':
                if (after !== before) await this.walk(this.pos(a.to));
                break;
            case 'push': {
                if (after.boxes === before.boxes) break;
                const from = this.pos(before.boxes.boxes[a.box]);
                const spr = this.scene.getSprite(`box_${a.box}`);
                // шпиц подбегает к клетке за коробкой (по соседней стороне от направления толчка)
                const behind = { x: from.x - (a.dir === 'right' ? 115 : a.dir === 'left' ? -115 : 0), y: from.y - (a.dir === 'front' ? 70 : a.dir === 'back' ? -70 : 0) };
                await this.walk(behind);
                const to = this.pos(after.boxes.boxes[a.box]);
                this.scene.playSfx('sfx_crate_hit');
                await Promise.all([
                    spr ? this.tween(spr, { x: to.x, y: to.y }, PUSH_MS) : Promise.resolve(),
                    sp ? this.tween(sp, { x: from.x, y: from.y }, PUSH_MS) : Promise.resolve(),
                ]);
                spr?.setDepth(to.y);
                break;
            }
            case 'sniff': {
                const near = this.pos({ row: 1, col: 5 });
                await this.walk(near);
                if (sp && this.scene.hasSpitzAction('sniff')) await this.scene.playSpitzAction(sp, 'sniff');
                break;
            }
            case 'climb': {
                const top = this.pos({ row: 0, col: 5 });
                await this.walk(this.pos({ row: 0, col: 3 }));
                if (sp) {
                    if (after.onTop) {
                        await this.tween(sp, { x: top.x, y: top.y - 150 }, 420);
                        sp.setDepth(top.y + 100);
                    } else {
                        await this.tween(sp, { y: sp.y - 100 }, 220);
                        await this.tween(sp, { y: sp.y + 100 }, 220);   // падает в шерсть
                    }
                }
                break;
            }
            case 'bark':
                if (sp && this.scene.hasSpitzAction('bark')) void this.scene.playSpitzAction(sp, 'bark');
                this.scene.playSfx('sfx_spitz_bark');
                if (after.ticTacGone && !before.ticTacGone) {
                    const pend = this.scene.getSprite('pendulum');
                    for (const name of ['tik_cage', 'tak_cage']) {
                        const spr = this.scene.getSprite(name);
                        if (spr) void this.tween(spr, { x: (pend?.x ?? 825), y: (pend?.y ?? 890) - 120, alpha: 0 }, 700);
                    }
                    await new Promise<void>(r => this.scene.time.delayedCall(700, () => r()));
                }
                break;
            case 'pull': {
                if (!after.stopperOut) break;
                const stopper = this.scene.getSprite('stopper');
                if (stopper) await this.tween(stopper, { y: stopper.y + 260, alpha: 0 }, 500);
                break;
            }
            case 'reset': {
                this.layoutBoxes();
                const s0 = this.pos(after.boxes.spitz);
                if (sp) { sp.setPosition(s0.x, s0.y).setDepth(s0.y); }
                break;
            }
        }
    }

    /** Щеколда отщёлкнута изнутри: Ксюша выходит из клетки, управление возвращается ей. */
    private async finish (): Promise<void>
    {
        const s = this.scene;
        const caged = s.getSprite('ksyusha_caged');
        caged?.setVisible(false);
        for (const name of ['tik_cage', 'tak_cage']) s.getSprite(name)?.setVisible(false);
        for (const spr of this.hidden) spr.setVisible(true);
        this.hidden = [];
        s.placeKsyusha(s.map.points.cage_exit ?? { x: 560, y: 930 });
        s.setKsyushaHidden(false);
        this.cleanup(true);
    }

    /** Закрытие без решения (смена уровня): ничего не выдаём. */
    abort (): void { this.cleanup(false); }

    private cleanup (solved: boolean): void
    {
        for (const off of this.offs) off();
        this.offs = [];
        const done = this.done;
        this.done = null;
        bus.emit('spitz:mode', { on: false, canReset: false });
        done?.(solved);
    }
}
