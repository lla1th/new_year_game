import type { GameObjects } from 'phaser';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import { ALL_LIT, pressRelay, relayHint, SIGNAL_START } from '../logic/signals';
import { puzzleButton, puzzleLabel } from './puzzleStyle';

export class SignalScreen extends OverlayScreen {
    private mask = SIGNAL_START;
    isSolved() { return this.mask === ALL_LIT; }

    create(root: GameObjects.Container) {
        const { scene } = this;
        const face = scene.add.graphics();
        face.fillStyle(0x162533).fillRoundedRect(-500, -255, 540, 540, 28);
        face.lineStyle(4, 0xbc905e).strokeRoundedRect(-500, -255, 540, 540, 28);
        const display = puzzleLabel(scene, 285, -172, '', 60, { color: UI_GOLD });
        root.add([face, display, puzzleLabel(scene, 0, -334, 'Вокзальное табло', 42, { color: UI_GOLD }),
            puzzleLabel(scene, 286, -12, 'Чтобы прочитать время, зажги все девять ламп.\n\nКаждая кнопка переключает свою лампу и соседние по вертикали и горизонтали.', 25,
                { lineSpacing: 5, wordWrap: { width: 415 } })]);
        const lamps = Array.from({ length: 9 }, (_, i) => {
            const x = -230 + (i % 3 - 1) * 170, y = 15 + (Math.floor(i / 3) - 1) * 170;
            const bulb = scene.add.graphics({ x, y });
            const hit = scene.add.circle(x, y, 77).setName('signal-' + i).setInteractive({ cursor: 'var(--cursor-action)' });
            hit.on('pointerdown', () => {
                if (this.isSolved()) return;
                this.mask = pressRelay(this.mask, i);
                refresh();
                this.services.progress();
                this.services.sfx(this.isSolved() ? 'sfx_solve' : 'sfx_click');
                if (this.isSolved()) scene.time.delayedCall(1000, () => this.solve());
            });
            root.add([bulb, hit]);
            return bulb;
        });
        const refresh = (hint = -1) => {
            display.setText(this.isSolved() ? '23:59' : '– – : – –');
            lamps.forEach((g, i) => {
                const lit = this.mask & (1 << i);
                g.clear().fillStyle(0x101521).fillCircle(0, 5, 73);
                g.lineStyle(5, i === hint ? 0x9feaff : 0xad7e51).strokeCircle(0, 0, 71);
                g.fillStyle(lit ? 0xffb13d : 0x374555).fillCircle(0, 0, 58);
                g.fillStyle(lit ? 0xffec94 : 0x223345).fillCircle(0, 0, 49);
                if (lit) g.fillStyle(0xfffbe0).fillEllipse(-16, -21, 22, 14);
                if (i === hint) g.lineStyle(4, 0x9feaff).strokeCircle(0, 0, 78);
            });
        };
        puzzleButton(root, 285, 186, 285, 60, 'Показать ход', 25, 'signal-hint', () => {
            if (!this.isSolved()) refresh(relayHint(this.mask));
        });
        puzzleButton(root, 285, 267, 285, 60, 'Сначала', 25, 'signal-reset', () => {
            if (!this.isSolved()) { this.mask = SIGNAL_START; refresh(); }
        });
        refresh();
    }
}
