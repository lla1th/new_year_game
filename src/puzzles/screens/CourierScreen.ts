import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { WHEN, WHERE, isDeliverable, rememberCourierChoice, type When, type Where } from '../logic/courier';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;
const BTN = { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#3e2723', backgroundColor: '#f3e9d2', padding: { x: 16, y: 12 }, fixedWidth: 520, align: 'center' };

/** Окно «Вызвать Курьера» (бланк телеграммы): куда и к скольки. «На Луну» → «Не возим. — М.», выбрать снова. */
export class CourierScreen extends OverlayScreen {
    private where: Where = 'home';
    private when: When = 'midnight';
    private done = false;
    private btns = new Map<string, GameObjects.Text>();
    private info: GameObjects.Text;

    isSolved(): boolean { return this.done; }

    create(container: GameObjects.Container): void {
        const s = this.scene;
        container.add(s.add.rectangle(0, 0, 1000, 700, 0xf6efd9).setStrokeStyle(6, 0x6b4a2b));
        container.add(s.add.text(0, -300, t('finale.courier.title'), { fontFamily: 'Georgia, serif', fontSize: '44px', color: '#3e2723' }).setOrigin(0.5));
        const row = (label: string, y: number, ids: readonly string[], kind: 'where' | 'when') => {
            container.add(s.add.text(-460, y - 50, label, { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#3e2723' }));
            ids.forEach((id, i) => {
                const b = s.add.text(-260 + i * 540, y + 10, t(`finale.courier.${kind}.${id}`), BTN as never).setOrigin(0.5)
                    .setInteractive({ useHandCursor: true }).setName(`courier-${kind}-${id}`);
                b.on('pointerdown', () => { if (this.done) return; if (kind === 'where') this.where = id as Where; else this.when = id as When; this.refresh(); });
                this.btns.set(`${kind}-${id}`, b); container.add(b);
            });
        };
        row(t('finale.courier.where'), -150, WHERE, 'where');
        row(t('finale.courier.when'), 20, WHEN, 'when');
        const go = s.add.text(0, 220, t('finale.courier.go'), { fontFamily: 'sans-serif', fontSize: '38px', color: '#3e2723', backgroundColor: '#8bc34a', padding: { x: 30, y: 14 } })
            .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName('courier-go');
        go.on('pointerdown', () => { void this.onGo(); });
        container.add(go);
        this.info = s.add.text(0, 300, '', { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#b23a2a', align: 'center', wordWrap: { width: 900 } }).setOrigin(0.5);
        container.add(this.info);
        this.refresh();
    }

    private refresh(): void {
        for (const [k, b] of this.btns) b.setBackgroundColor(k === `where-${this.where}` || k === `when-${this.when}` ? '#ffd75e' : '#f3e9d2');
    }

    private async onGo(): Promise<void> {
        if (this.done) return;
        const choice = { where: this.where, when: this.when };
        if (!isDeliverable(choice)) { this.info.setText(t('finale.courier.moon')); return; }
        rememberCourierChoice(choice);
        this.done = true;
        this.info.setText(t('finale.courier.sent'));
        this.scene.time.delayedCall(1200, () => this.solve());
    }
}
