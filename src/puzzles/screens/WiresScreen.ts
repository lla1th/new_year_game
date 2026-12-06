import type { GameObjects, Input } from 'phaser';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { getGameData } from '../../game/data/gameData';
import { WIRES_LEVEL, createWires, drawPath, emptyCells, isSolved, type Cell, type WireColor, type WiresState } from '../logic/wires';

const CELL = 100;
const COLORS: Record<WireColor, number> = { red: 0xe53935, yellow: 0xffc107, blue: 0x1e88e5 };
// Second cue besides colour (UI_UX §8): each colour has its own mark.
const MARKS: Record<WireColor, string> = { red: '●', yellow: '★', blue: '◆' };

/** P-GEN: провода генератора. Тянуть провод от лампочки (левый столбец) к клемме того же цвета, не пересекая другие. */
export class WiresScreen extends OverlayScreen {
    private state: WiresState | null = null;
    private container: GameObjects.Container;
    private gfx: GameObjects.Graphics;
    private drag: { color: WireColor; cells: Cell[] } | null = null;
    private solvedOnce = false;
    private flash: GameObjects.Graphics | null = null;
    private caption: GameObjects.Text | null = null;

    isSolved(): boolean { return this.state ? isSolved(this.state) : false; }

    create(container: GameObjects.Container): void {
        this.container = container;
        this.state ??= createWires(WIRES_LEVEL);   // the wires stay while the district is loaded (closing keeps them)
        const s = this.scene;
        const n = WIRES_LEVEL.size;
        const half = (n * CELL) / 2;
        container.add(s.add.rectangle(0, 0, n * CELL + 40, n * CELL + 40, 0x1b2333, 0.95)
            .setStrokeStyle(6, 0xd4a537).setInteractive({ cursor: 'var(--cursor-aim)' }));
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
            container.add(s.add.rectangle(-half + c * CELL + CELL / 2, -half + r * CELL + CELL / 2, CELL - 6, CELL - 6, 0x2b3550, 1));
        }
        for (const b of WIRES_LEVEL.blocked ?? []) {
            const { x, y } = this.center(b);
            container.add(s.add.rectangle(x, y, CELL - 6, CELL - 6, 0x4a4f5c, 1).setStrokeStyle(4, 0x222222));
            container.add(s.add.text(x, y, '⚙', { fontFamily: 'sans-serif', fontSize: '44px', color: '#9aa0ad' }).setOrigin(0.5));   // клёпка: сюда провод не проходит
        }
        this.flash = s.add.graphics();
        container.add(this.flash);
        this.gfx = s.add.graphics();
        container.add(this.gfx);
        this.caption = s.add.text(0, -half - 50, getGameData()?.texts.t('fair.gen.rule') ?? '', { fontFamily: 'sans-serif', fontSize: '30px', color: '#fff3c4', align: 'center', wordWrap: { width: 1000 } }).setOrigin(0.5);
        container.add(this.caption);
        for (const p of WIRES_LEVEL.pairs) for (const end of [p.a, p.b]) {
            const { x, y } = this.center(end);
            container.add(s.add.circle(x, y, 40, COLORS[p.color]).setStrokeStyle(6, 0x111111));
            container.add(s.add.text(x, y, MARKS[p.color], { fontFamily: 'sans-serif', fontSize: '40px', color: '#111111' }).setOrigin(0.5));
        }
        const reset = s.add.text(0, half + 70, '↺', { fontFamily: 'sans-serif', fontSize: '56px', color: '#ffffff', backgroundColor: '#2d3a7a', padding: { x: 24, y: 4 } })
            .setOrigin(0.5).setInteractive({ cursor: 'var(--cursor-action)' }).setName('wires-reset');
        reset.on('pointerdown', () => { if (!this.isSolved()) { this.state = createWires(WIRES_LEVEL); this.flash?.clear(); this.redraw(); } });
        container.add(reset);
        s.input.on('pointerdown', this.onDown, this);
        s.input.on('pointermove', this.onMove, this);
        s.input.on('pointerup', this.onUp, this);
        this.redraw();
    }

    onClosed(): void {
        this.scene.input.off('pointerdown', this.onDown, this);
        this.scene.input.off('pointermove', this.onMove, this);
        this.scene.input.off('pointerup', this.onUp, this);
        this.drag = null;
    }

    private center(cell: Cell): { x: number; y: number } {
        const half = (WIRES_LEVEL.size * CELL) / 2;
        return { x: -half + cell.c * CELL + CELL / 2, y: -half + cell.r * CELL + CELL / 2 };
    }

    private cellAt(p: Input.Pointer): Cell | null {
        const half = (WIRES_LEVEL.size * CELL) / 2;
        const x = p.worldX - this.container.x + half, y = p.worldY - this.container.y + half;
        const c = Math.floor(x / CELL), r = Math.floor(y / CELL);
        return r >= 0 && c >= 0 && r < WIRES_LEVEL.size && c < WIRES_LEVEL.size ? { r, c } : null;
    }

    private onDown(p: Input.Pointer): void {
        if (!this.state || this.isSolved()) return;
        const cell = this.cellAt(p);
        const pair = cell && WIRES_LEVEL.pairs.find(q => [q.a, q.b].some(e => e.r === cell.r && e.c === cell.c));
        if (!cell || !pair) return;
        this.drag = { color: pair.color, cells: [cell] };
        this.redraw();
    }

    private onMove(p: Input.Pointer): void {
        if (!this.drag || !p.isDown) return;
        const cell = this.cellAt(p);
        if (!cell) return;
        const cells = this.drag.cells;
        const last = cells[cells.length - 1];
        if (last.r === cell.r && last.c === cell.c) return;
        const back = cells.length > 1 && cells[cells.length - 2].r === cell.r && cells[cells.length - 2].c === cell.c;
        if (back) { cells.pop(); this.redraw(); return; }
        if (Math.abs(last.r - cell.r) + Math.abs(last.c - cell.c) !== 1) return;
        const next = [...cells, cell];
        if (drawPath(this.state!, this.drag.color, next) === this.state) { this.redraw(true); return; }   // blocked: red flash
        cells.push(cell);
        this.redraw();
    }

    private onUp(): void {
        if (!this.drag || !this.state) return;
        const next = drawPath(this.state, this.drag.color, this.drag.cells);
        if (next !== this.state) this.state = next;
        this.drag = null;
        this.redraw();
        const connected = isSolved({ ...this.state, level: { ...this.state.level, fillAll: false } });
        if (connected && !isSolved(this.state)) this.showEmpty();
        if (isSolved(this.state) && !this.solvedOnce) {
            this.solvedOnce = true;
            this.services.sfx('sfx_solve');
            this.scene.time.delayedCall(700, () => this.solve());
        }
    }

    /** Все провода проведены, но панель заполнена не вся: пустые клетки подсвечиваются. */
    private showEmpty(): void {
        if (!this.state || !this.flash) return;
        const g = this.flash.clear().setAlpha(1);
        g.fillStyle(0xff5252, 0.45);
        for (const cell of emptyCells(this.state)) { const { x, y } = this.center(cell); g.fillRect(x - CELL / 2 + 3, y - CELL / 2 + 3, CELL - 6, CELL - 6); }
        this.caption?.setText(getGameData()?.texts.t('fair.gen.fill') ?? '');
        this.scene.tweens.add({ targets: g, alpha: 0, duration: 1800, delay: 400 });
    }

    private redraw(blocked = false): void {
        if (!this.state) return;
        const g = this.gfx.clear();
        const drag = this.drag;
        const paths = drag && drag.cells.length > 1
            ? { ...this.state.paths, [drag.color]: drag.cells }
            : this.state.paths;
        for (const [color, cells] of Object.entries(paths) as [WireColor, Cell[]][]) {
            if (!cells || cells.length < 2) continue;
            g.lineStyle(28, blocked && this.drag?.color === color ? 0xff1744 : COLORS[color], 1);
            g.beginPath();
            const first = this.center(cells[0]);
            g.moveTo(first.x, first.y);
            for (const cell of cells.slice(1)) { const { x, y } = this.center(cell); g.lineTo(x, y); }
            g.strokePath();
        }
    }
}
