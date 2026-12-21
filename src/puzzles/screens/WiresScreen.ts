import type { GameObjects, Input } from 'phaser';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { getGameData } from '../../game/data/gameData';
import { UI_GOLD } from '../../ui/canvasTheme';
import { RETURN_CIRCUIT, WIRES_LEVEL, createWires, drawPath, emptyCells, isSolved, randomWiresLevel, joinsPair, extendWirePath, commitTouchPath, type Cell, type WireColor, type WiresState } from '../logic/wires';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { loadArcadeProgress, saveArcadeProgress } from '../../state/SaveService';
import { CELL, MARKS, drawCable, drawMount, drawPanel, drawTerminal } from './wirePanel';
import { localPointer, mobileBoard, MOBILE_BOARD } from './mobileLayout';

const HALF = WIRES_LEVEL.size * CELL / 2;
const COLUMN_X = -413, COLUMN_W = 176;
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
    private caption!: GameObjects.Text;
    private reset!: ReturnType<typeof puzzleButton>;
    private terminals = new Map<WireColor, { bulb: GameObjects.Graphics; socket: GameObjects.Graphics; light: GameObjects.Graphics }>();
    private drag: { pointerId: number; pair: Pair; cells: Cell[]; position: Point; tip: Point } | null = null;
    private touchPath: { pair: Pair; cells: Cell[] } | null = null;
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
        const touch = this.mobile;
        const side = touch ? MOBILE_BOARD.sideX : COLUMN_X;
        const columnWidth = touch ? MOBILE_BOARD.sideWidth : COLUMN_W;
        this.playfield = touch ? mobileBoard(container, 0, 0, this.state.level.size * CELL + 24) : container;
        this.touchPath = null;
        const texts = getGameData()?.texts;
        const panel = scene.add.graphics();
        drawPanel(panel, this.state.level.size);
        for (const cell of this.state.level.blocked ?? []) drawMount(panel, center(cell));
        this.flash = scene.add.graphics();
        this.cable = scene.add.graphics();
        this.playfield.add([panel, this.flash, this.cable]);
        // Левая колонка между рамкой арта (болт ≈ x −520, патрубок ≈ y 150–210) и сеткой (x −312): всё внутри неё.
        const [name, step] = this.arcade
            ? (texts?.t('fair.gen.arcade.title') ?? '').replace('{n}', String(this.panels + 1)).split('·').map(part => part.trim())
            : this.state.level === WIRES_LEVEL ? ['Питание гирлянды', '1 / 2'] : ['Обратная цепь', '2 / 2'];
        container.add([
            puzzleLabel(scene, side, touch ? -366 : -272, step ?? '', touch ? 32 : 26, { color: UI_GOLD }).setName('wires-step'),
            puzzleLabel(scene, side, touch ? -293 : -217, name, touch ? 40 : 30,
                { color: UI_GOLD, fontStyle: 'bold', wordWrap: { width: columnWidth }, lineSpacing: -2 }).setName('wires-title'),
        ]);
        this.advancing = false;

        this.caption = puzzleLabel(scene, side, touch ? -190 : -156, '', touch ? 31 : 21, { wordWrap: { width: columnWidth }, lineSpacing: 3 }).setOrigin(0.5, 0);
        container.add(this.caption);
        this.showRule();
        const lamps = scene.add.graphics();
        if (touch) {
            lamps.fillStyle(0x171820).fillRoundedRect(side - 220, 121, 440, 115, 18);
            lamps.lineStyle(2, 0x9d7156).strokeRoundedRect(side - 220, 121, 440, 115, 18);
        } else {
            lamps.fillStyle(0x171820).fillRoundedRect(350, -238, 166, 335, 18);
            lamps.lineStyle(2, 0x9d7156).strokeRoundedRect(350, -238, 166, 335, 18);
            lamps.lineStyle(1, 0x554841).strokeRoundedRect(357, -231, 152, 321, 14);
        }
        container.add(lamps);
        this.state.level.pairs.forEach((pair, index) => {
            const { a, b, color } = pair;
            const bulb = scene.add.graphics(center(a));
            const socket = scene.add.graphics(center(b));
            const light = scene.add.graphics({ x: touch ? side + (index - 1) * 145 : 433, y: touch ? 178 : -181 + 110 * index });
            this.terminals.set(color, { bulb, socket, light });
            this.playfield.add([bulb, socket]);
            container.add(light);
            for (const mark of [bulb, socket, light]) {
                (mark === light ? container : this.playfield).add(puzzleLabel(scene, mark.x, mark.y - 1, MARKS[color], 23, { color: '#fff3d4', strokeThickness: 3 }));
            }
        });
        this.reset = puzzleButton(container, touch ? side : 431, touch ? 337 : 236, touch ? 440 : 187, touch ? 105 : 56, `↺ ${texts?.t('ui.reset') ?? 'Сброс'}`, 25, 'wires-reset', () => {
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
        this.state = this.mobile ? commitTouchPath(this.state, drag.pair, drag.cells) : drawPath(this.state, drag.pair.color, drag.cells);
        this.touchPath = this.mobile && !joinsPair(drag.cells, drag.pair) ? { pair: drag.pair, cells: [...drag.cells] } : null;
        this.drag = null;
        this.redraw();
        if (this.arcade && isSolved(this.state)) {
            this.advancing = true;
            this.reset.setState(false);
            this.caption.setText(getGameData()?.texts.t('fair.gen.arcade.done') ?? '');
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
            this.caption.setText(getGameData()?.texts.t('fair.gen.power') ?? '');
            this.services.sfx('sfx_solve');
            this.scene.time.delayedCall(800, () => this.solve());
        } else if (this.allConnected()) this.showEmpty();
    }

    private showRule(): void {
        this.caption.setText(this.mobile ? 'Соедини одинаковые символы. Заполни все свободные клетки. Веди провод пальцем или нажимай соседние клетки по очереди.' : getGameData()?.texts.t('fair.gen.rule') ?? '');
    }

    private showEmpty(): void {
        const g = this.flash.clear().setAlpha(1).fillStyle(0xcc665a, 0.48);
        for (const cell of emptyCells(this.state)) {
            const { x, y } = center(cell);
            g.fillRoundedRect(x - CELL / 2 + 3, y - CELL / 2 + 3, CELL - 6, CELL - 6, 8);
        }
        this.caption.setText(getGameData()?.texts.t('fair.gen.fill') ?? '');
        this.scene.tweens.killTweensOf(g);
        this.scene.tweens.add({ targets: g, alpha: 0.38, duration: 1300, delay: 500 });
    }

    private redraw(blocked = false): void {
        const g = this.cable.clear();
        for (const pair of this.state.level.pairs) {
            const { color } = pair;
            const drag = this.drag?.pair === pair ? this.drag : null;
            const cells = drag?.cells ?? (this.touchPath?.pair === pair ? this.touchPath.cells : this.state.paths[color]) ?? [];
            const joined = joinsPair(cells, pair);
            const terminals = this.terminals.get(color)!;
            drawTerminal(terminals.bulb, color, true, joined);
            drawTerminal(terminals.socket, color, false, joined);
            drawTerminal(terminals.light, color, true, joined);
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
            if (knots.length > 1) drawCable(g, knots, color, !joined, Boolean(drag && blocked));
            if (this.mobile && !joined && (drag || this.touchPath?.pair === pair) && cells.length) {
                const { x, y } = center(cells[cells.length - 1]);
                g.lineStyle(4, 0xffe6aa, 0.95).strokeCircle(x, y, CELL * 0.42);
            }
        }
    }
}
