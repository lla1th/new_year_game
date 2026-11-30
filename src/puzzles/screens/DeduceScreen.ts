import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { MAIN_CLUE_IDS, type ClueId } from '../../game/data/types';
import { QUESTIONS, checkAnswer } from '../logic/deduce';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;
const BTN = { fontFamily: 'Georgia, serif', fontSize: '26px', color: '#3e2723', backgroundColor: '#f3e9d2', padding: { x: 12, y: 10 } };

/** P-DEDUCE: «Кто Дух?» → «Куда ушёл?» → «Где прячется?». К каждому вопросу прикладывают улики; ошибка — сомнение вслух, без штрафа. */
export class DeduceScreen extends OverlayScreen {
    private q = 0;
    private picked = new Set<ClueId>();
    private wrongInRow = 0;
    private busy = false;
    private title: GameObjects.Text;
    private hint: GameObjects.Text;
    private cards = new Map<ClueId, GameObjects.Text>();

    isSolved(): boolean { return this.q >= QUESTIONS.length; }

    create(container: GameObjects.Container): void {
        const s = this.scene;
        this.title = s.add.text(0, -320, '', { fontFamily: 'Georgia, serif', fontSize: '42px', color: '#ffffff', align: 'center' }).setOrigin(0.5);
        container.add(this.title);
        MAIN_CLUE_IDS.forEach((c, i) => {
            const found = this.services.state.hasClue(c);
            const b = s.add.text(-300 + (i % 2) * 600, -220 + Math.floor(i / 2) * 90, found ? t(`clue.${c}.title`) : t('notebook.clue.unknown'), { ...BTN, fixedWidth: 520, align: 'center' })
                .setOrigin(0.5).setName(`deduce-card-${c}`);
            if (found) { b.setInteractive({ useHandCursor: true }); b.on('pointerdown', () => this.toggle(c)); }
            this.cards.set(c, b); container.add(b);
        });
        const go = s.add.text(0, 300, t('deduce.go'), { fontFamily: 'sans-serif', fontSize: '36px', color: '#3e2723', backgroundColor: '#8bc34a', padding: { x: 28, y: 12 } })
            .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName('deduce-go');
        go.on('pointerdown', () => { void this.onGo(); });
        container.add(go);
        this.hint = s.add.text(0, 230, '', { fontFamily: 'Georgia, serif', fontSize: '28px', color: '#ffd75e', align: 'center', wordWrap: { width: 1000 } }).setOrigin(0.5);
        container.add(this.hint);
        this.refresh();
    }

    private toggle(c: ClueId): void {
        if (this.picked.has(c)) this.picked.delete(c); else this.picked.add(c);
        this.refresh();
    }

    private refresh(): void {
        const q = QUESTIONS[Math.min(this.q, QUESTIONS.length - 1)];
        this.title.setText(t(`deduce.${q.id}.q`));
        for (const [c, b] of this.cards) b.setBackgroundColor(this.picked.has(c) ? '#ffd75e' : '#f3e9d2');
    }

    private async onGo(): Promise<void> {
        if (this.busy || this.isSolved()) return;
        this.busy = true;
        try {
            const q = QUESTIONS[this.q];
            if (checkAnswer(q, [...this.picked])) {
                await this.services.say('ksyusha', `deduce.${q.id}.ok`);
                this.q++; this.picked.clear(); this.wrongInRow = 0; this.hint.setText('');
                if (this.isSolved()) { this.services.sfx('sfx_solve'); this.solve(); return; }
                this.refresh();
            } else {
                this.wrongInRow++;
                await this.services.say('ksyusha', 'deduce.wrong');
                if (this.wrongInRow >= 2) this.hint.setText(t(`deduce.${q.id}.hint`));
            }
        } finally { this.busy = false; }
    }
}
