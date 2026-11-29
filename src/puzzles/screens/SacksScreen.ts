import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { LABELS, assign, createSacks, taste, type SackLabel, type SacksState } from '../logic/sacks';

const XS = [-360, 0, 360];
const t = (k: string) => getGameData()?.texts.t(k) ?? k;

/** P-SACKS: три мешка, все таблички врут. Шпиц пробует один мешок; игрок подписывает правду и жмёт «Готово». */
export class SacksScreen extends OverlayScreen {
    private state: SacksState = createSacks();
    private guess: Record<SackLabel, SackLabel> = { sugar: 'sugar', salt: 'salt', mix: 'mix' };
    private guessTexts = new Map<SackLabel, GameObjects.Text>();
    private info: GameObjects.Text;

    isSolved(): boolean { return this.state.solved; }

    create(container: GameObjects.Container): void {
        const s = this.scene;
        container.add(s.add.text(0, -330, t('factory.sacks.title'), { fontFamily: 'Georgia, serif', fontSize: '36px', color: '#ffffff', align: 'center', wordWrap: { width: 1100 } }).setOrigin(0.5));
        LABELS.forEach((label, i) => {
            const x = XS[i];
            container.add(s.add.ellipse(x, -40, 240, 300, 0xc9a66b).setStrokeStyle(6, 0x5d4037));
            container.add(s.add.text(x, -150, t(`factory.sacks.label.${label}`), { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#3e2723', backgroundColor: '#f3e9d2', padding: { x: 10, y: 4 } }).setOrigin(0.5));
            const tasteBtn = s.add.text(x, 150, t('factory.sacks.taste'), { fontFamily: 'sans-serif', fontSize: '30px', color: '#ffffff', backgroundColor: '#2d3a7a', padding: { x: 16, y: 10 } })
                .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName(`sacks-taste-${label}`);
            tasteBtn.on('pointerdown', () => this.onTaste(label));
            container.add(tasteBtn);
            const g = s.add.text(x, 240, '', { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#3e2723', backgroundColor: '#ffd75e', padding: { x: 16, y: 10 } })
                .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName(`sacks-guess-${label}`);
            g.on('pointerdown', () => { this.guess[label] = LABELS[(LABELS.indexOf(this.guess[label]) + 1) % LABELS.length]; this.refresh(); });
            this.guessTexts.set(label, g);
            container.add(g);
        });
        const done = s.add.text(0, 340, t('factory.sacks.done'), { fontFamily: 'sans-serif', fontSize: '36px', color: '#3e2723', backgroundColor: '#8bc34a', padding: { x: 28, y: 12 } })
            .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName('sacks-done');
        done.on('pointerdown', () => this.onDone());
        container.add(done);
        this.info = s.add.text(0, -260, '', { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#ffd75e' }).setOrigin(0.5);
        container.add(this.info);
        this.refresh();
    }

    private refresh(): void {
        for (const [label, txt] of this.guessTexts) txt.setText(`${t('factory.sacks.inside')}: ${t(`factory.sacks.label.${this.guess[label]}`)}`);
        this.info.setText(this.state.tasted ? `${t(`factory.sacks.label.${this.state.tasted.sack}`)} → ${t(`factory.sacks.label.${this.state.tasted.content}`)}` : '');
    }

    private onTaste(label: SackLabel): void {
        if (this.state.solved || this.state.tasted) return;   // one taste per attempt
        this.state = taste(this.state, label);
        this.refresh();
        void this.services.say('spitz', `factory.sacks.tastes.${this.state.tasted!.content}`);
    }

    private onDone(): void {
        if (this.state.solved) return;
        this.state = assign(this.state, this.guess);
        if (this.state.solved) {
            this.services.sfx('sfx_solve');
            this.scene.time.delayedCall(600, () => this.solve());
            return;
        }
        if (this.state.mistakes >= 2) this.services.state.setFlag('FACTORY_SACKS_HELP');
        this.services.progress();
        this.refresh();
        void this.services.say('spitz', 'factory.sacks.wrong');
    }
}
