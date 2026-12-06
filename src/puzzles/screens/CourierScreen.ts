import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { WHEN, WHERE, isDeliverable, rememberCourierChoice, type When, type Where } from '../logic/courier';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;
const BTN = { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#3e2723', backgroundColor: '#f8ebcc', padding: { x: 16, y: 12 }, fixedWidth: 405, align: 'center' };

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
        if (s.textures.exists('ui_courier_window')) {
            container.add(s.add.image(0, 0, 'ui_courier_window').setDisplaySize(1160, 750));
        } else {
            container.add(s.add.rectangle(0, 0, 1160, 750, 0xf6efd9).setStrokeStyle(6, 0x6b4a2b));
        }
        container.add(s.add.text(0, -232, t('finale.courier.title'), { fontFamily: 'Georgia, serif', fontSize: '42px', color: '#3e2723' }).setOrigin(0.5));
        const row = (label: string, y: number, ids: readonly string[], kind: 'where' | 'when') => {
            container.add(s.add.text(-437, y - 46, label, { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#3e2723' }));
            ids.forEach((id, i) => {
                const b = s.add.text(-222 + i * 444, y + 18, t(`finale.courier.${kind}.${id}`), BTN).setOrigin(0.5)
                    .setInteractive({ cursor: 'var(--cursor-action)' }).setName(`courier-${kind}-${id}`);
                b.on('pointerdown', () => { if (this.done) return; if (kind === 'where') this.where = id as Where; else this.when = id as When; this.refresh(); });
                this.btns.set(`${kind}-${id}`, b); container.add(b);
            });
        };
        row(t('finale.courier.where'), -130, WHERE, 'where');
        row(t('finale.courier.when'), 4, WHEN, 'when');
        const go = s.add.text(0, 145, t('finale.courier.go'), { fontFamily: 'Georgia, serif', fontSize: '36px', color: '#fff0cf', backgroundColor: '#642836', padding: { x: 30, y: 14 } })
            .setOrigin(0.5).setInteractive({ cursor: 'var(--cursor-action)' }).setName('courier-go');
        go.on('pointerdown', () => { void this.onGo(); });
        container.add(go);
        const back = s.add.text(-390, 145, t('ui.back'), {
            fontFamily: 'Georgia, serif', fontSize: '30px', color: '#fff0cf', backgroundColor: '#642836', padding: { x: 18, y: 12 },
        }).setOrigin(0, 0.5).setInteractive({ cursor: 'var(--cursor-action)' }).setName('courier-back');
        back.on('pointerdown', () => this.close());
        container.add(back);
        this.info = s.add.text(0, 228, '', { fontFamily: 'Georgia, serif', fontSize: '27px', color: '#792b2b', align: 'center', wordWrap: { width: 860 } }).setOrigin(0.5);
        container.add(this.info);
        this.refresh();
    }

    private refresh(): void {
        for (const [k, b] of this.btns) b.setBackgroundColor(k === `where-${this.where}` || k === `when-${this.when}` ? '#e6ba71' : '#f8ebcc');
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
