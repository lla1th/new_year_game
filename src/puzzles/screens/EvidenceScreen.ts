import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { UI_FONT, UI_GOLD } from '../../ui/canvasTheme';
import { puzzleLabel } from './puzzleStyle';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import type { ExpressClueId } from '../../game/data/types';
import { flagOf, presentCard, suspect, SUSPECTS, type SuspectId } from '../logic/case';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;

/** Допрос: подозреваемому предъявляют карточку из Блокнота. Верная — признание или оправдание, неверная — шутка без штрафа. */
export class EvidenceScreen extends OverlayScreen {
    constructor(private readonly who: SuspectId) { super(); }

    private busy = false;

    create(container: GameObjects.Container): void {
        const s = this.scene;
        const def = suspect(this.who);
        container.add(puzzleLabel(s, 0, -340, `${t('express.ask.title')}: ${getGameData()?.characters.names[def.speaker] ?? def.speaker}`, 40,
            { color: UI_GOLD, fontStyle: 'bold' }));
        const cards = this.services.state.clues.filter((c): c is ExpressClueId => SUSPECTS.some(({ against, alibi }) => c === against || c === alibi));
        if (!cards.length) {
            container.add(s.add.text(0, 0, t('express.ask.empty'), { fontFamily: UI_FONT, fontSize: '34px', color: '#ffd75e', align: 'center', wordWrap: { width: 1000 } }).setOrigin(0.5));
            return;
        }
        cards.forEach((card, i) => {
            const col = i % 3, row = Math.floor(i / 3);
            const b = s.add.text(-370 + col * 370, -240 + row * 78, t(`clue.${card}.title`), {
                fontFamily: UI_FONT, fontSize: '25px', color: '#3e2723', backgroundColor: '#f3e9d2', padding: { x: 18, y: 11 }, fixedWidth: 352, align: 'center',
            }).setOrigin(0.5).setInteractive({ cursor: 'var(--cursor-action)' }).setName(`ask-card-${card}`);
            b.on('pointerover', () => b.setBackgroundColor('#f6d69a'));
            b.on('pointerout', () => b.setBackgroundColor('#f3e9d2'));
            b.on('pointerdown', () => { void this.onCard(card); });
            container.add(b);
        });
    }

    private async onCard(card: ExpressClueId): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        const { state, say, progress } = this.services;
        const def = suspect(this.who);
        const r = presentCard(state, this.who, card);
        try {
            if (r === 'confess') {
                state.setFlag(flagOf('CONFESSED', this.who)); progress();
                await say(def.speaker, `express.${this.who}.confess`);
                this.solve();
            } else if (r === 'clear') {
                state.setFlag(flagOf('CLEARED', this.who)); progress();
                await say('ksyusha', `express.${this.who}.clear`);
                this.solve();
            } else if (r === 'repeat') {
                await say('ksyusha', 'express.ask.repeat');
            } else {
                await say(def.speaker, `express.${this.who}.wrong`);
            }
        } finally { this.busy = false; }
    }
}
