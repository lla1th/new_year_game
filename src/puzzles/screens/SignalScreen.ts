import type { GameObjects } from 'phaser';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import { ALL_LIT, pressRelay, relayHint, SIGNAL_START } from '../logic/signals';
import { fitBoard, sprite, zone } from './fullScene';
import { puzzleButton, puzzleLabel } from './puzzleStyle';

const LAMP = 'pz_signals_lamp';
const PLATE = zone(9, 48.5, 17, 86);
const WINDOW = zone(55.5, 88.5, 31, 48);
const CELL = 170;

/** Станционный щит: девять ламп на железном листе, время — в окне соседнего щита. */
export class SignalScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'pz_signals_bg';
    readonly art = [LAMP];
    private mask = SIGNAL_START;
    isSolved() { return this.mask === ALL_LIT; }

    create(root: GameObjects.Container) {
        const { scene } = this;
        const board = fitBoard(root, PLATE, CELL * 3 + 30);
        const display = puzzleLabel(scene, WINDOW.cx, WINDOW.cy, '', 110, { color: UI_GOLD }).setName('signal-time');
        root.add([display,
            puzzleLabel(scene, WINDOW.cx, 556, 'Вокзальное табло', 40, { color: UI_GOLD }),
            puzzleLabel(scene, WINDOW.cx, 642, 'Чтобы прочитать время, зажги все девять ламп. Кнопка переключает свою лампу и соседние: сверху, снизу и по бокам.', 31,
                { wordWrap: { width: 690 } })]);
        const glow = scene.add.graphics();
        board.add(glow);
        const hits: GameObjects.Arc[] = [];
        const lamps = Array.from({ length: 9 }, (_, i) => {
            const x = (i % 3 - 1) * CELL, y = (Math.floor(i / 3) - 1) * CELL;
            // У лампы сверху и снизу кронштейны: стекло чуть ниже середины кадра.
            const lamp = sprite(scene, LAMP, 0, 150, 224).setPosition(x, y - 9);
            board.add(lamp);
            const hit = scene.add.circle(x, y, 80).setName('signal-' + i).setInteractive({ cursor: 'var(--cursor-action)' });
            hit.on('pointerdown', () => {
                if (this.isSolved()) return;
                this.mask = pressRelay(this.mask, i);
                refresh();
                this.services.progress();
                this.services.sfx(this.isSolved() ? 'sfx_solve' : 'sfx_click');
                if (this.isSolved()) scene.time.delayedCall(1000, () => this.solve());
            });
            hits.push(hit);
            return lamp;
        });
        const ring = scene.add.graphics();
        board.add([ring, ...hits]);
        const refresh = (hint = -1) => {
            display.setText(this.isSolved() ? '23:59' : '– – : – –');
            glow.clear();
            ring.clear();
            lamps.forEach((lamp, i) => {
                const lit = Boolean(this.mask & (1 << i));
                const { x, y } = hits[i];
                lamp.setFrame(lit ? 1 : 0);
                if (lit) for (const [r, alpha] of [[92, .1], [78, .16]] as const) glow.fillStyle(0xffb13d, alpha).fillCircle(x, y, r);
                if (i === hint) ring.lineStyle(7, 0x9feaff).strokeCircle(x, y, 74);
            });
        };
        puzzleButton(root, 1188, 772, 330, 118, 'Показать ход', 32, 'signal-hint', () => {
            if (!this.isSolved()) refresh(relayHint(this.mask));
        });
        puzzleButton(root, 1556, 772, 330, 118, 'Сначала', 32, 'signal-reset', () => {
            if (!this.isSolved()) { this.mask = SIGNAL_START; refresh(); }
        });
        refresh();
    }
}
