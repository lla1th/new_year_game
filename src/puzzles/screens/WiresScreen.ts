import type { GameObjects, Input } from 'phaser';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { getGameData } from '../../game/data/gameData';
import { RETURN_CIRCUIT, WIRES_LEVEL, createWires, drawPath, emptyCells, isSolved, randomWiresLevel, joinsPair, extendWirePath, commitTouchPath, type Cell, type WireColor, type WiresState } from '../logic/wires';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { loadArcadeProgress, saveArcadeProgress } from '../../state/SaveService';
import { CELL, MARKS, drawCable, drawMount, drawPanel, drawTerminal } from './wirePanel';
import { boxText, fitBoard, INK, sprite, zone } from './fullScene';
import { localPointer } from './mobileLayout';

const HALF = WIRES_LEVEL.size * CELL / 2;
const PANEL = zone(30.4, 69.8, 17.5, 85.5);
const PAPER = { step: zone(8, 25, 25.5, 30), title: zone(8, 25, 30, 41), rule: zone(8, 25, 42, 75) };
/** Три гнезда на правой дверце. */
const SOCKETS = [30.2, 47.2, 64.1].map(y => ({ x: 83.6 * 19.2, y: y * 10.8 }));
const BULBS = 'pz_wires_bulbs';
const BULB_FRAME: Record<WireColor, number> = { red: 0, yellow: 1, blue: 2 };
const same = (a: Cell, b: Cell) => a.r === b.r && a.c === b.c;
type Point = { x: number; y: number };
type Pair = typeof WIRES_LEVEL.pairs[number];

function center({ r, c }: Cell): Point {
    return { x: c * CELL - HALF + CELL / 2, y: r * CELL - HALF + CELL / 2 };
}

function cellAt({ x, y }: Point): Cell | null {
    const c = Math.floor((x + HALF) / CELL), r = Math.floor((y + HALF) / CELL);
    return r >= 0 && c >= 0 && r < WIRES_LEVEL.size && c < WIRES_LEVEL.size ? { r, c } : null;
}

export class WiresScreen extends OverlayScreen {
    private state: WiresState = createWires(WIRES_LEVEL);
    private container!: GameObjects.Container;
    private playfield!: GameObjects.Container;
    private cable!: GameObjects.Graphics;
    private flash!: GameObjects.Graphics;
    private caption!: ReturnType<typeof boxText>;
    private reset!: ReturnType<typeof puzzleButton>;
    private terminals = new Map<WireColor, { glow: GameObjects.Graphics; bulb: GameObjects.Image; socket: GameObjects.Graphics; light: GameObjects.Image }>();
    private drag: { pointerId: number; pair: Pair; cells: Cell[]; position: Point; tip: Point } | null = null;
    private touchPath: { pair: Pair; cells: Cell[] } | null = null;
    readonly fullscreen = true;
    readonly bg = 'pz_wires_bg';
    readonly art = [BULBS];
    /** Мини-игра после прохождения: панели случайные и бесконечные, счёт собранных хранится отдельно. */
    private readonly arcade: boolean;
    private panels = 0;
    private advancing = false;

    constructor(arcade = false) {
        super();
        this.arcade = arcade;
        if (!arcade) return;
        this.panels = loadArcadeProgress().wires;
        this.state = createWires(randomWiresLevel(this.panels));
    }

    isSolved(): boolean { return !this.arcade && this.state.level === RETURN_CIRCUIT && isSolved(this.state); }

    create(container: GameObjects.Container): void {
        this.container = container;
        this.terminals.clear();
        const { scene } = this;
        this.playfield = fitBoard(container, PANEL, this.state.level.size * CELL + 24);
        this.touchPath = null;
        const texts = getGameData()?.texts;
        const panel = scene.add.graphics();
        drawPanel(panel, this.state.level.size);
        for (const cell of this.state.level.blocked ?? []) drawMount(panel, center(cell));
        this.flash = scene.add.graphics();
        this.cable = scene.add.graphics();
        this.playfield.add([panel, this.flash, this.cable]);
        const [name, step] = this.arcade
            ? (texts?.t('fair.gen.arcade.title') ?? '').replace('{n}', String(this.panels + 1)).split('·').map(part => part.trim())
            : this.state.level === WIRES_LEVEL ? ['Питание гирлянды', '1 / 2'] : ['Обратная цепь', '2 / 2'];
        boxText(container, PAPER.step, 32, { ...INK, color: '#9a5a2c' }, 'wires-step').set(step ?? '');
        boxText(container, PAPER.title, 40, { ...INK, fontStyle: 'bold' }, 'wires-title').set(name);
        this.advancing = false;

        this.caption = boxText(container, PAPER.rule, 33, INK, 'wires-status');
        this.showRule();
        const glow = scene.add.graphics();
        container.add(glow);
        this.state.level.pairs.forEach((pair, index) => {
            const { a, b, color } = pair;
            const bulb = sprite(scene, BULBS, BULB_FRAME[color], 66, 98).setPosition(center(a).x, center(a).y);
            const socket = scene.add.graphics(center(b));
            const light = sprite(scene, BULBS, BULB_FRAME[color], 108, 162).setPosition(SOCKETS[index].x, SOCKETS[index].y - 3);
            this.terminals.set(color, { glow, bulb, socket, light });
            this.playfield.add([bulb, socket]);
            container.add(light);
            for (const mark of [bulb, socket, light]) {
                (mark === light ? container : this.playfield).add(puzzleLabel(scene, mark.x, mark.y + (mark === light ? -17 : mark === bulb ? -10 : -1), MARKS[color], mark === light ? 42 : 25, { color: '#fff3d4', strokeThickness: mark === light ? 6 : 4 }));
            }
        });
        this.reset = puzzleButton(container, 84 * 19.2, 78.6 * 10.8, 300, 104, `↺ ${texts?.t('ui.reset') ?? 'Сброс'}`, 34, 'wires-reset', () => {
            if (this.isSolved() || this.advancing) return;
            this.drag = null;
            this.touchPath = null;
            this.state = createWires(this.state.level);
            this.flash.clear();
            this.showRule();
            this.redraw();
        });
        scene.input.on('pointerdown', this.onDown, this);
        scene.input.on('pointermove', this.onMove, this);
        scene.input.on('pointerup', this.onUp, this);
        scene.input.on('pointerupoutside', this.onUp, this);
        if (this.allConnected() && !this.isSolved()) this.showEmpty();
        this.redraw();
    }

    onClosed(): void {
        this.scene.input.off('pointerdown', this.onDown, this);
        this.scene.input.off('pointermove', this.onMove, this);
        this.scene.input.off('pointerup', this.onUp, this);
        this.scene.input.off('pointerupoutside', this.onUp, this);
        this.drag = null;
        this.touchPath = null;
    }

    private allConnected(): boolean {
        return this.state.level.pairs.every(pair => joinsPair(this.state.paths[pair.color] ?? [], pair));
    }

    private local(p: Input.Pointer): Point {
        return localPointer(this.playfield, p);
    }

    private onDown(p: Input.Pointer): void {
        if (this.isSolved() || this.advancing || this.drag || p.rightButtonDown()) return;
        const position = this.local(p);
        const cell = cellAt(position);
        if (!cell) return;
        const terminal = this.state.level.pairs.find(({ a, b }) => same(a, cell) || same(b, cell));
        const continuation = this.mobile ? this.touchPath : null;
        const pair = continuation && (!terminal || terminal === continuation.pair) &&
            !joinsPair(continuation.cells, continuation.pair) ? continuation.pair : terminal;
        if (!pair) return;
        this.flash.clear();
        this.showRule();
        const cells = continuation?.pair === pair && !joinsPair(continuation.cells, pair)
            ? [...continuation.cells] : [cell];
        this.drag = { pointerId: p.id, pair, cells, position, tip: position };
        if (cells.length > 0 && !same(cells[cells.length - 1], cell)) {
            // Tap a neighbouring cell to continue a cable, or tap its start again to restart it.
            if (same(cells[0], cell)) this.drag.cells = [cell];
            else this.extend(this.drag, cell);
        }
        this.redraw();
    }

    private onMove(p: Input.Pointer): void {
        const drag = this.drag;
        if (!drag || drag.pointerId !== p.id || !p.isDown) return;
        const position = this.local(p);
        const previous = drag.position;
        const steps = Math.max(1, Math.ceil(Math.hypot(position.x - previous.x, position.y - previous.y) / (CELL / 5)));
        for (let i = 1; i <= steps; i++) {
            const cell = cellAt({ x: previous.x + (position.x - previous.x) * i / steps, y: previous.y + (position.y - previous.y) * i / steps });
            if (cell) this.extend(drag, cell);
        }
        drag.position = position;
        const last = drag.cells[drag.cells.length - 1];
        const underPointer = cellAt(position);
        const blocked = !underPointer || !same(underPointer, last);
        const point = center(last);
        const clamp = (v: number) => Math.max(-35, Math.min(35, v));
        drag.tip = blocked ? point : { x: point.x + clamp(position.x - point.x), y: point.y + clamp(position.y - point.y) };
        this.redraw(blocked);
    }

    private extend(drag: NonNullable<WiresScreen['drag']>, cell: Cell): void {
        drag.cells = extendWirePath(this.state, drag.pair, drag.cells, cell);
    }

    private onUp(p: Input.Pointer): void {
        const drag = this.drag;
        if (!drag || drag.pointerId !== p.id) return;
        if (joinsPair(this.state.paths[drag.pair.color] ?? [], drag.pair) && !joinsPair(drag.cells, drag.pair)) {
            this.drag = this.touchPath = null;
            this.redraw();
            return;
        }
        this.state = this.mobile ? commitTouchPath(this.state, drag.pair, drag.cells) : drawPath(this.state, drag.pair.color, drag.cells);
        this.touchPath = this.mobile && !joinsPair(drag.cells, drag.pair) ? { pair: drag.pair, cells: [...drag.cells] } : null;
        this.drag = null;
        this.redraw();
        if (this.arcade && isSolved(this.state)) {
            this.advancing = true;
            this.reset.setState(false);
            this.caption.set(getGameData()?.texts.t('fair.gen.arcade.done') ?? '');
            this.services.sfx('sfx_solve');
            this.panels = saveArcadeProgress({ wires: this.panels + 1 }).wires;
            this.scene.time.delayedCall(1100, () => {
                if (!this.container.active) return;
                this.onClosed();
                this.container.removeAll(true);
                this.state = createWires(randomWiresLevel(this.panels));
                this.create(this.container);
            });
        } else if (isSolved(this.state) && this.state.level === WIRES_LEVEL) {
            this.services.progress();
            this.services.sfx('sfx_chime');
            this.onClosed();
            this.container.removeAll(true);
            this.state = createWires(RETURN_CIRCUIT);
            this.create(this.container);
        } else if (this.isSolved()) {
            this.reset.setState(false);
            this.caption.set(getGameData()?.texts.t('fair.gen.power') ?? '');
            this.services.sfx('sfx_solve');
            this.scene.time.delayedCall(800, () => this.solve());
        } else if (this.allConnected()) this.showEmpty();
    }

    private showRule(): void {
        this.caption.set(this.mobile ? 'Соедини одинаковые символы. Заполни все свободные клетки. Веди провод пальцем или нажимай соседние клетки по очереди.' : getGameData()?.texts.t('fair.gen.rule') ?? '');
    }

    private showEmpty(): void {
        const g = this.flash.clear().setAlpha(1).fillStyle(0xcc665a, 0.48);
        for (const cell of emptyCells(this.state)) {
            const { x, y } = center(cell);
            g.fillRoundedRect(x - CELL / 2 + 3, y - CELL / 2 + 3, CELL - 6, CELL - 6, 8);
        }
        this.caption.set(getGameData()?.texts.t('fair.gen.fill') ?? '');
        this.scene.tweens.killTweensOf(g);
        this.scene.tweens.add({ targets: g, alpha: 0.38, duration: 1300, delay: 500 });
    }

    private redraw(blocked = false): void {
        const g = this.cable.clear();
        this.terminals.values().next().value?.glow.clear();
        for (const pair of this.state.level.pairs) {
            const { color } = pair;
            const drag = this.drag?.pair === pair ? this.drag : null;
            const cells = drag?.cells ?? (this.touchPath?.pair === pair ? this.touchPath.cells : this.state.paths[color]) ?? [];
            const joined = joinsPair(cells, pair);
            const terminals = this.terminals.get(color)!;
            const frame = BULB_FRAME[color] + (joined ? 3 : 0);
            terminals.bulb.setFrame(frame);
            terminals.light.setFrame(frame);
            drawTerminal(terminals.socket, color, joined);
            if (joined) for (const [r, alpha] of [[112, .16], [84, .24]] as const) terminals.glow.fillStyle(0xffdf8a, alpha).fillCircle(terminals.light.x, terminals.light.y, r);
            const knots = cells.map((cell, index) => {
                const point = center(cell);
                if (index > 0 && index < cells.length - 1) {
                    point.x += cell.r % 2 ? 5 : -5;
                    point.y += cell.c % 2 ? 7 : -7;
                }
                return point;
            });
            if (drag && !joined) {
                const last = knots[knots.length - 1];
                if (Math.hypot(last.x - drag.tip.x, last.y - drag.tip.y) > 5) knots.push(drag.tip);
            }
            if (knots.length > 1) drawCable(g, knots, color, !joined, false);
            if (drag && !joined) {
                const { x, y } = drag.tip;
                if (this.mobile) g.lineStyle(5, 0xffe6aa).lineBetween(x, y, x, y - 50).strokeCircle(x, y - 58, 9);
                if (blocked && cellAt(drag.position)) {
                    g.lineStyle(5, 0xffbd52);
                    for (let i = 0; i < 6; i++) {
                        const dx = Math.cos(i * Math.PI / 3), dy = Math.sin(i * Math.PI / 3);
                        g.lineBetween(x + dx * 14, y + dy * 14, x + dx * 30, y + dy * 30);
                    }
                }
            }
            if (this.mobile && !joined && (drag || this.touchPath?.pair === pair) && cells.length) {
                const { x, y } = center(cells[cells.length - 1]);
                g.lineStyle(4, 0xffe6aa, 0.95).strokeCircle(x, y, CELL * 0.42);
            }
        }
    }
}
