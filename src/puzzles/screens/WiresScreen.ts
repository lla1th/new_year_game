import type { GameObjects, Input } from 'phaser';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { WIRES_LEVEL, createWires, drawPath, isSolved, type Cell, type WireColor, type WiresState } from '../logic/wires';

const CELL = 120;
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

    isSolved(): boolean { return this.state ? isSolved(this.state) : false; }

    create(container: GameObjects.Container): void {
        this.container = container;
        this.state ??= createWires(WIRES_LEVEL);   // the wires stay while the district is loaded (closing keeps them)
        const s = this.scene;
        const n = WIRES_LEVEL.size;
        const half = (n * CELL) / 2;
        container.add(s.add.rectangle(0, 0, n * CELL + 40, n * CELL + 40, 0x1b2333, 0.95).setStrokeStyle(6, 0xd4a537));
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
            container.add(s.add.rectangle(-half + c * CELL + CELL / 2, -half + r * CELL + CELL / 2, CELL - 6, CELL - 6, 0x2b3550, 1));
        }
        this.gfx = s.add.graphics();
        container.add(this.gfx);
        for (const p of WIRES_LEVEL.pairs) for (const end of [p.a, p.b]) {
            const { x, y } = this.center(end);
            container.add(s.add.circle(x, y, 40, COLORS[p.color]).setStrokeStyle(6, 0x111111));
            container.add(s.add.text(x, y, MARKS[p.color], { fontFamily: 'sans-serif', fontSize: '40px', color: '#111111' }).setOrigin(0.5));
        }
        const reset = s.add.text(0, half + 70, '↺', { fontFamily: 'sans-serif', fontSize: '56px', color: '#ffffff', backgroundColor: '#2d3a7a', padding: { x: 24, y: 4 } })
            .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName('wires-reset');
        reset.on('pointerdown', () => { if (!this.isSolved()) { this.state = createWires(WIRES_LEVEL); this.redraw(); } });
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
        if (isSolved(this.state) && !this.solvedOnce) {
            this.solvedOnce = true;
            this.services.sfx('sfx_solve');
            this.scene.time.delayedCall(700, () => this.solve());
        }
    }

    private redraw(blocked = false): void {
        if (!this.state) return;
        const g = this.gfx.clear();
        const paths = { ...this.state.paths, ...(this.drag ? { [this.drag.color]: this.drag.cells } : {}) };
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
