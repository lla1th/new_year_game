import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { UI_FONT } from '../../ui/canvasTheme';
import { puzzleButton } from './puzzleStyle';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { WHEN, WHERE, isDeliverable, rememberCourierChoice, type When, type Where } from '../logic/courier';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;
const BTN = { fontFamily: UI_FONT, fontSize: '30px', color: '#3e2723', backgroundColor: '#f8ebcc', padding: { x: 16, y: 12 }, fixedWidth: 405, align: 'center' };

/** Окно «Вызвать Курьера» (бланк телеграммы): куда и к скольки. «На Луну» → «Не возим. — М.», выбрать снова. */
export class CourierScreen extends OverlayScreen {
    private where: Where | null = null;
    private when: When | null = null;
    private stamp = [0, 0, 0, 0];
    private done = false;
    private btns = new Map<string, GameObjects.Text>();
    private info: GameObjects.Text;

    isSolved(): boolean { return this.done; }

    create(container: GameObjects.Container): void {
        const s = this.scene;
        this.btns.clear();
        if (s.textures.exists('ui_courier_window')) {
            container.add(s.add.image(0, 0, 'ui_courier_window').setDisplaySize(1160, 750));
        } else {
            container.add(s.add.rectangle(0, 0, 1160, 750, 0xf6efd9).setStrokeStyle(6, 0x6b4a2b));
        }
        container.add(s.add.text(0, -232, t('finale.courier.title'), { fontFamily: UI_FONT, fontSize: '42px', color: '#3e2723' }).setOrigin(0.5));
        const row = (label: string, y: number, ids: readonly string[], kind: 'where' | 'when') => {
            container.add(s.add.text(-437, y - 46, label, { fontFamily: UI_FONT, fontSize: '30px', color: '#3e2723' }));
            ids.forEach((id, i) => {
                const b = s.add.text(-222 + i * 444, y + 18, t(`finale.courier.${kind}.${id}`), BTN).setOrigin(0.5)
                    .setInteractive({ cursor: 'var(--cursor-action)' }).setName(`courier-${kind}-${id}`);
                b.on('pointerdown', () => { if (this.done) return; if (kind === 'where') this.where = id as Where; else this.when = id as When; this.refresh(); });
                this.btns.set(`${kind}-${id}`, b); container.add(b);
            });
        };
        row(t('finale.courier.where'), -150, WHERE, 'where');
        row(t('finale.courier.when'), -32, WHEN, 'when');
        container.add(s.add.text(-432, 86, 'Штемпель · время за 9 минут до остановки часов в 23:59. Нажми на цифры.', {
            fontFamily: UI_FONT, fontSize: '22px', color: '#3e2723', wordWrap: { width: 485 },
        }).setOrigin(0, 0.5));
        this.stamp.forEach((digit, i) => {
            const x = 132 + 78 * i + (i >= 2 ? 18 : 0);
            const button = puzzleButton(container, x, 86, 69, 63, String(digit), 32, 'courier-digit-' + i, () => {
                if (this.done) return;
                this.stamp[i] = (this.stamp[i] + 1) % 10;
                button.caption.setText(String(this.stamp[i]));
            });
        });
        puzzleButton(container, 0, 178, 282, 64, t('finale.courier.go'), 29, 'courier-go', () => { void this.onGo(); });
        puzzleButton(container, -322, 178, 180, 56, t('ui.back'), 26, 'courier-back', () => this.close());
        this.info = s.add.text(0, 252, '', { fontFamily: UI_FONT, fontSize: '27px', color: '#792b2b', align: 'center', wordWrap: { width: 860 } }).setOrigin(0.5);
        container.add(this.info);
        this.refresh();
    }

    private refresh(): void {
        for (const [k, b] of this.btns) b.setBackgroundColor(k === `where-${this.where}` || k === `when-${this.when}` ? '#e6ba71' : '#f8ebcc');
    }

    private async onGo(): Promise<void> {
        if (this.done) return;
        if (!this.where || !this.when) { this.info.setText('Заполни адрес и время доставки.'); return; }
        const choice = { where: this.where, when: this.when };
        if (!isDeliverable(choice)) { this.info.setText(t('finale.courier.moon')); return; }
        if (this.stamp.join('') !== '2350') { this.info.setText('Проверь штемпель. Сколько было на часах за девять минут до 23:59?'); return; }
        rememberCourierChoice(choice);
        this.done = true;
        this.info.setText(t('finale.courier.sent'));
        this.scene.time.delayedCall(1200, () => this.solve());
    }
}
