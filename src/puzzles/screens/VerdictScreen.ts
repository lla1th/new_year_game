import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { EXPRESS_CLUE_IDS, type ExpressClueId } from '../../game/data/types';
import { flagOf, judge, noteFor, SUSPECTS, suspect, type SuspectId } from '../logic/case';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;
type Pick = SuspectId | 'nobody';
const BTN = { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#3e2723', backgroundColor: '#f3e9d2', padding: { x: 14, y: 10 } };

/** Доска улик: кого обвинить («Никто: он замер») и три доказательства. Верный вердикт закрывает экран победой; неверное обвинение — записка М2. */
export class VerdictScreen extends OverlayScreen {
    private accused: Pick | null = null;
    private slots: (ExpressClueId | null)[] = [null, null, null];
    private busy = false;
    private accusedBtns = new Map<Pick, GameObjects.Text>();
    private slotTexts: GameObjects.Text[] = [];
    private hint: GameObjects.Text;

    create(container: GameObjects.Container): void {
        const s = this.scene;
        const cards = this.services.state.clues.filter((c): c is ExpressClueId => (EXPRESS_CLUE_IDS as readonly string[]).includes(c));
        container.add(s.add.text(0, -360, t('express.board.title'), { fontFamily: 'Georgia, serif', fontSize: '40px', color: '#3e2723' }).setOrigin(0.5));
        if (cards.length < 3) {
            container.add(s.add.text(0, 0, t('express.board.few'), { fontFamily: 'Georgia, serif', fontSize: '36px', color: '#3e2723', align: 'center', wordWrap: { width: 900 } }).setOrigin(0.5));
            return;
        }
        const picks: Pick[] = [...SUSPECTS.map(x => x.id), 'nobody'];
        picks.forEach((p, i) => {
            const label = p === 'nobody' ? t('express.board.nobody') : getGameData()?.characters.names[suspect(p).speaker] ?? p;
            const b = s.add.text(-480 + (i % 3) * 480, -290 + Math.floor(i / 3) * 80, label, { ...BTN, fixedWidth: 440, align: 'center' })
                .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName(`verdict-pick-${p}`);
            b.on('pointerdown', () => { this.accused = p; this.refresh(); });
            this.accusedBtns.set(p, b); container.add(b);
        });
        for (let i = 0; i < 3; i++) {
            const slot = s.add.text(-420 + i * 420, -80, '', { ...BTN, fixedWidth: 380, fixedHeight: 80, align: 'center' })
                .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName(`verdict-slot-${i}`);
            slot.on('pointerdown', () => { this.slots[i] = null; this.refresh(); });
            this.slotTexts.push(slot); container.add(slot);
        }
        cards.forEach((c, i) => {
            const b = s.add.text(-420 + (i % 3) * 420, 40 + Math.floor(i / 3) * 70, t(`clue.${c}.title`), { ...BTN, fontSize: '26px', fixedWidth: 380, align: 'center', backgroundColor: '#ffe9a8' })
                .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName(`verdict-card-${c}`);
            b.on('pointerdown', () => { if (!this.slots.includes(c)) { const k = this.slots.indexOf(null); if (k >= 0) this.slots[k] = c; this.refresh(); } });
            container.add(b);
        });
        const go = s.add.text(0, 330, t('express.board.go'), { fontFamily: 'sans-serif', fontSize: '36px', color: '#3e2723', backgroundColor: '#8bc34a', padding: { x: 28, y: 12 } })
            .setOrigin(0.5).setInteractive({ useHandCursor: true }).setName('verdict-go');
        go.on('pointerdown', () => { void this.onGo(); });
        container.add(go);
        this.hint = s.add.text(0, 270, '', { fontFamily: 'Georgia, serif', fontSize: '28px', color: '#ffd75e', align: 'center', wordWrap: { width: 1000 } }).setOrigin(0.5);
        container.add(this.hint);
        this.refresh();
    }

    private refresh(): void {
        for (const [p, b] of this.accusedBtns) b.setBackgroundColor(this.accused === p ? '#ffd75e' : '#f3e9d2');
        this.slotTexts.forEach((tx, i) => tx.setText(this.slots[i] ? t(`clue.${this.slots[i]}.title`) : `${i + 1}`));
        const a = this.accused;
        const hint = a && a !== 'nobody' && this.services.state.hasFlag(flagOf('ACCUSED', a)) ? t(`express.hint.${a}`) : '';
        this.hint?.setText(hint);
    }

    private async onGo(): Promise<void> {
        if (this.busy || this.accused === null) return;
        this.busy = true;
        const { state, say, note, progress } = this.services;
        try {
            const who = this.accused;
            const v = judge(who === 'nobody' ? null : who, this.slots.filter((c): c is ExpressClueId => c !== null));
            if (v === 'win') {
                state.setFlag('EXPRESS_VERDICT'); progress();
                this.solve();
            } else if (v === 'wrong_accused' && who !== 'nobody') {
                state.setFlag(flagOf('ACCUSED', who)); progress();
                await say(suspect(who).speaker, `express.verdict.offended.${who}`);
                await note(noteFor(who));
                this.refresh();
            } else {
                await say('ksyusha', 'express.verdict.weak');
            }
        } finally { this.busy = false; }
    }
}
