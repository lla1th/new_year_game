import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { EXPRESS_CLUE_IDS, type ExpressClueId } from '../../game/data/types';
import { flagOf, judge, noteFor, SUSPECTS, suspect, type SuspectId } from '../logic/case';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;
type Pick = SuspectId | 'nobody';
const BTN = { fontFamily: 'Georgia, serif', fontSize: '25px', color: '#3e2723', backgroundColor: '#f3e9d2',
    padding: { x: 10, y: 8 }, fixedWidth: 350, align: 'center' };
const column = (index: number) => -374 + index % 3 * 374;

/** Доска улик: кого обвинить («Никто: он замер») и три доказательства. Верный вердикт закрывает экран победой; неверное обвинение — записка М2. */
export class VerdictScreen extends OverlayScreen {
    private accused: Pick | null = null;
    private slots: (ExpressClueId | null)[] = [null, null, null];
    private busy = false;
    private accusedBtns = new Map<Pick, GameObjects.Text>();
    private cardBtns = new Map<ExpressClueId, GameObjects.Text>();
    private slotTexts: GameObjects.Text[] = [];
    private hint?: GameObjects.Text;
    private submit?: GameObjects.Text;

    create(container: GameObjects.Container): void {
        const s = this.scene;
        const cards = this.services.state.clues.filter((c): c is ExpressClueId => (EXPRESS_CLUE_IDS as readonly string[]).includes(c));
        this.accusedBtns.clear();
        this.cardBtns.clear();
        this.slotTexts = [];
        container.add(s.add.text(0, -350, t('express.board.title'), { fontFamily: 'Georgia, serif', fontSize: '38px',
            color: '#3e2723', backgroundColor: '#f3e9d2', padding: { x: 16, y: 6 } }).setOrigin(0.5));
        const picks: Pick[] = [...SUSPECTS.map(x => x.id), 'nobody'];
        picks.forEach((p, i) => {
            const label = p === 'nobody' ? t('express.board.nobody') : getGameData()?.characters.names[suspect(p).speaker] ?? p;
            const b = s.add.text(column(i), -279 + Math.floor(i / 3) * 56, label, BTN)
                .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName(`verdict-pick-${p}`);
            b.on('pointerdown', () => {
                if (this.busy) return;
                this.accused = p;
                this.refresh();
            });
            this.accusedBtns.set(p, b); container.add(b);
        });
        for (let i = 0; i < 3; i++) {
            const slot = s.add.text(column(i), -136, '', { ...BTN, fixedHeight: 52 })
                .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName(`verdict-slot-${i}`);
            slot.on('pointerdown', () => {
                if (this.busy) return;
                this.slots[i] = null;
                this.refresh();
            });
            this.slotTexts.push(slot); container.add(slot);
        }
        container.add(s.add.text(0, -80, t('express.board.instructions'), { ...BTN, fontSize: '24px', fixedWidth: 0 })
            .setOrigin(0.5));
        cards.forEach((c, i) => {
            const b = s.add.text(column(i), -19 + Math.floor(i / 3) * 56, t(`clue.${c}.title`), BTN)
                .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName(`verdict-card-${c}`);
            b.on('pointerdown', () => {
                if (this.busy) return;
                const placed = this.slots.indexOf(c);
                const empty = this.slots.indexOf(null);
                if (placed >= 0) this.slots[placed] = null;
                else if (empty >= 0) this.slots[empty] = c;
                this.refresh();
            });
            this.cardBtns.set(c, b);
            container.add(b);
        });
        if (cards.length < 3) container.add(s.add.text(0, 158, t('express.board.few'), {
            ...BTN, fixedWidth: 900, fontSize: '27px', wordWrap: { width: 840 },
        }).setOrigin(0.5));
        this.submit = s.add.text(0, 341, t('express.board.go'), { ...BTN, fixedWidth: 330, fontSize: '30px', backgroundColor: '#eec876' })
            .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName('verdict-go');
        this.submit.on('pointerdown', () => { void this.onGo(); });
        container.add(this.submit);
        this.hint = s.add.text(0, 278, '', { ...BTN, fixedWidth: 0, fontSize: '24px', wordWrap: { width: 1040 } })
            .setOrigin(0.5).setName('verdict-hint');
        container.add(this.hint);
        this.refresh();
    }

    private refresh(): void {
        if (!this.submit?.active) return;
        for (const [p, b] of this.accusedBtns) {
            b.setBackgroundColor(this.wasAccused(p) ? '#d9c6af' : this.accused === p ? '#ffd75e' : '#f3e9d2');
        }
        for (const [c, b] of this.cardBtns) b.setBackgroundColor(this.slots.includes(c) ? '#ffd75e' : '#f3e9d2');
        this.slotTexts.forEach((tx, i) => tx.setText(this.slots[i] ? t(`clue.${this.slots[i]}.title`) : t('express.board.empty_slot')));
        const a = this.accused;
        const ruledOut = a && this.wasAccused(a);
        this.hint?.setText(ruledOut ? `${t('express.board.excluded')} ${t(`express.hint.${a}`)}` : '').setVisible(!!ruledOut);
        this.submit.setAlpha(this.canSubmit() ? 1 : 0.55);
    }

    private wasAccused(pick: Pick): boolean {
        return pick !== 'nobody' && this.services.state.hasFlag(flagOf('ACCUSED', pick));
    }

    private canSubmit(): boolean {
        return !this.busy && this.accused !== null && !this.wasAccused(this.accused) && this.slots.every(Boolean);
    }

    private async onGo(): Promise<void> {
        const who = this.accused;
        if (who === null || !this.canSubmit()) return;
        this.busy = true;
        this.refresh();
        const { state, say, note, progress } = this.services;
        try {
            const v = judge(who === 'nobody' ? null : who, this.slots.filter((c): c is ExpressClueId => c !== null));
            if (v === 'win') {
                state.setFlag('EXPRESS_VERDICT'); progress();
                this.solve();
            } else if (v === 'wrong_accused' && who !== 'nobody') {
                state.setFlag(flagOf('ACCUSED', who)); progress();
                await say(suspect(who).speaker, `express.verdict.offended.${who}`);
                await note(noteFor(who));
                this.services.checkpoint();
            } else {
                await say('ksyusha', 'express.verdict.weak');
            }
        } finally {
            this.busy = false;
            this.refresh();
        }
    }
}
