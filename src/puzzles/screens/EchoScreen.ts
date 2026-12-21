import type { GameObjects } from 'phaser';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import { puzzleButton, puzzleLabel } from './puzzleStyle';

/** A short visual memory game. Replay is always available, including without sound. */
export class EchoScreen extends OverlayScreen {
    private sequence: number[];
    private step = 0;
    private showing = false;

    constructor(private fork: number) {
        super();
        this.sequence = Array.from({ length: 3 + fork }, () => Math.floor(Math.random() * 3));
        if (this.sequence.every(i => i === this.sequence[0])) this.sequence[1] = (this.sequence[0] + 1) % 3;
    }

    isSolved() { return this.step === this.sequence.length; }

    create(root: GameObjects.Container) {
        const { scene, fork } = this;
        const touch = this.mobile;
        const stepX = touch ? 435 : 320;
        const buttonWidth = touch ? 392 : 264;
        const buttonHeight = touch ? 205 : 133;
        const buttonY = touch ? 24 : 21;
        this.showing = false;
        this.step = 0;
        const status = puzzleLabel(scene, 0, touch ? 199 : 172, '', touch ? 34 : 30, { color: UI_GOLD, wordWrap: { width: touch ? 1250 : 1000 } });
        const progress = puzzleLabel(scene, 0, -117, '', touch ? 42 : 32);
        root.add([
            puzzleLabel(scene, 0, touch ? -355 : -307, fork ? 'Лесное эхо   ·   ' + fork + ' / 3' : 'Защёлка клетки', touch ? 48 : 42, { color: UI_GOLD }),
            puzzleLabel(scene, 0, -217, fork ? 'Повтори, откуда доносится эхо, чтобы услышать Василису.' :
                'Шпиц заметил, как мигает замок. Повтори порядок нажатий.', touch ? 36 : 27, { wordWrap: { width: touch ? 1250 : 900 } }),
            progress, status,
        ]);
        const update = () => progress.setText(this.sequence.map((_, i) => i < this.step ? '●' : '○').join('   '));
        const buttons = ['Слева', fork ? 'Прямо' : 'В центре', 'Справа'].map((name, i) =>
            puzzleButton(root, (i - 1) * stepX, buttonY, buttonWidth, buttonHeight, name, touch ? 44 : 32, 'echo-' + i, () => {
                if (this.showing || this.isSolved()) return;
                if (i !== this.sequence[this.step]) {
                    this.step = 0;
                    status.setText('Порядок сбился. Попробуй с начала или посмотри ещё раз.');
                    this.services.sfx('sfx_nope');
                } else {
                    this.step++;
                    status.setText(this.isSolved() ? (fork ? 'Слышишь?' : 'Замок открыт!') : 'Верно! Продолжай.');
                    this.services.sfx(this.isSolved() ? 'sfx_solve' : 'sfx_click');
                    if (this.isSolved()) scene.time.delayedCall(500, () => this.solve());
                }
                update();
            }));
        const light = scene.add.graphics();
        root.add(light);
        const replay = puzzleButton(root, 0, touch ? 333 : 294, touch ? 560 : 360, touch ? 110 : 65, 'Показать ещё раз', touch ? 36 : 26, 'echo-repeat', () => show());
        const show = () => {
            if (this.showing || this.isSolved()) return;
            this.showing = true;
            this.step = 0;
            update();
            replay.setState(false);
            status.setText('Запомни последовательность');
            buttons.forEach(b => b.setState(false));
            this.sequence.forEach((v, index) => {
                scene.time.delayedCall(750 + 800 * index, () => {
                    light.lineStyle(7, 0xffdc83).strokeRoundedRect((v - 1) * stepX - buttonWidth / 2 - 5, buttonY - buttonHeight / 2 - 5, buttonWidth + 10, buttonHeight + 10, 15);
                    buttons[v].setState(true, true);
                    scene.time.delayedCall(540, () => { light.clear(); buttons[v].setState(false); });
                });
            });
            scene.time.delayedCall(750 + 800 * this.sequence.length, () => {
                this.showing = false;
                buttons.forEach(b => b.setState());
                replay.setState();
                status.setText('Теперь твоя очередь');
            });
        };
        show();
    }
}
