import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { EXPRESS_CLUE_IDS, MAIN_CLUE_IDS, type ClueId } from '../../game/data/types';
import { PHRASES, checkPhrase } from '../logic/deduce';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;
const BTN = { fontFamily: 'Georgia, serif', fontSize: '26px', color: '#3e2723', backgroundColor: '#f3e9d2', padding: { x: 12, y: 10 } };

/** P-DEDUCE: «Дух — это ___» → слово из трёх → улики-доказательства → «Ответить». Ошибка — сомнение вслух, без штрафа. */
export class DeduceScreen extends OverlayScreen {
    private q = 0;
    private choice = -1;
    private picked = new Set<ClueId>();
    private wrongInRow = 0;
    private busy = false;
    private title: GameObjects.Text;
    private hint: GameObjects.Text;
    private words: GameObjects.Text[] = [];
    private cards = new Map<ClueId, GameObjects.Text>();

    isSolved(): boolean { return this.q >= PHRASES.length; }

    create(container: GameObjects.Container): void {
        const s = this.scene;
        this.title = s.add.text(0, -330, '', { fontFamily: 'Georgia, serif', fontSize: '40px', color: '#ffffff', align: 'center', wordWrap: { width: 1100 } }).setOrigin(0.5);
        container.add(this.title);
        for (let i = 0; i < 3; i++) {
            const b = s.add.text(-340 + i * 340, -250, '', { ...BTN, fixedWidth: 320, align: 'center' }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setName(`deduce-word-${i}`);
            b.on('pointerdown', () => { this.choice = i; this.refresh(); });
            this.words.push(b); container.add(b);
        }
        // доказательства: все найденные карточки, включая отвлекающие карточки экспресса
        const found = [...MAIN_CLUE_IDS, ...EXPRESS_CLUE_IDS].filter(c => this.services.state.hasClue(c));
        // до 31 карточки: три колонки по 36 px, чтобы сетка не заезжала на подсказку и «Ответить» (y ≥ 260)
        found.forEach((c, i) => {
            const b = s.add.text(-390 + (i % 3) * 390, -180 + Math.floor(i / 3) * 36, t(`clue.${c}.title`), { ...BTN, fontSize: '20px', padding: { x: 8, y: 4 }, fixedWidth: 370, align: 'center' })
                .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName(`deduce-card-${c}`);
            b.on('pointerdown', () => this.toggle(c));
            this.cards.set(c, b); container.add(b);
        });
        const go = s.add.text(0, 340, t('deduce.go'), { fontFamily: 'sans-serif', fontSize: '36px', color: '#3e2723', backgroundColor: '#8bc34a', padding: { x: 28, y: 12 } })
            .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName('deduce-go');
        go.on('pointerdown', () => { void this.onGo(); });
        container.add(go);
        this.hint = s.add.text(0, 285, '', { fontFamily: 'Georgia, serif', fontSize: '26px', color: '#ffd75e', align: 'center', wordWrap: { width: 1000 } }).setOrigin(0.5);
        container.add(this.hint);
        this.refresh();
    }

    private toggle(c: ClueId): void {
        if (this.picked.has(c)) this.picked.delete(c); else this.picked.add(c);
        this.refresh();
    }

    private refresh(): void {
        const p = PHRASES[Math.min(this.q, PHRASES.length - 1)];
        const word = this.choice >= 0 ? t(p.options[this.choice]) : '…';
        this.title.setText(t(`deduce.${p.id}.q`).replace('___', word));
        this.words.forEach((b, i) => { b.setText(t(p.options[i])).setBackgroundColor(i === this.choice ? '#ffd75e' : '#f3e9d2'); });
        for (const [c, b] of this.cards) b.setBackgroundColor(this.picked.has(c) ? '#ffd75e' : '#f3e9d2');
    }

    private async onGo(): Promise<void> {
        if (this.busy || this.isSolved()) return;
        this.busy = true;
        try {
            const p = PHRASES[this.q];
            const r = checkPhrase(p, this.choice, [...this.picked]);
            if (r === 'ok') {
                await this.services.say('ksyusha', `deduce.${p.id}.ok`);
                this.q++; this.choice = -1; this.picked.clear(); this.wrongInRow = 0; this.hint.setText('');
                if (this.isSolved()) { this.services.sfx('sfx_solve'); this.solve(); return; }
                this.refresh();
            } else {
                this.wrongInRow++;
                await this.services.say('ksyusha', r === 'word' ? 'deduce.wrong' : 'deduce.wrong_proof');
                if (this.wrongInRow >= 2) this.hint.setText(t(`deduce.${p.id}.hint`));
            }
        } finally { this.busy = false; }
    }
}
