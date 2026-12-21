import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { UI_FONT, UI_GOLD } from '../../ui/canvasTheme';
import { puzzleButton } from './puzzleStyle';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import type { ClueId } from '../../game/data/types';
import { assignWitness, checkCatEvidence, checkTimeline, DEDUCTION_CLUES, MOMENTS, WITNESSES, type Timeline } from '../logic/deduce';

const t = (key: string) => getGameData()?.texts.t(key) ?? key;
const CARD_X = [-360, 0, 360];

interface Card {
    paper: GameObjects.Rectangle;
    label: GameObjects.Text;
}

function showSelection(card: Card, selected: boolean): void {
    card.paper.setFillStyle(selected ? 0xf6d69a : 0xf6e9ce);
    card.paper.setStrokeStyle(selected ? 5 : 2, selected ? 0x963c3b : 0xb18a61);
}

/** P-DEDUCE: place timed witness accounts, then connect a cat trace with an identification clue. */
export class DeduceScreen extends OverlayScreen {
    private timeline: Timeline = {};
    private activeMoment: typeof MOMENTS[number] = 'earlier';
    private stage: 'timeline' | 'evidence' | 'route' | 'solved' = 'timeline';
    private route: number[] = [];
    private picked: ClueId[] = [];
    private board: GameObjects.Container;
    private feedback: GameObjects.Text;

    isSolved(): boolean { return this.stage === 'solved'; }
    private get cardX() { return this.mobile ? [-438, 0, 438] : CARD_X; }

    create(container: GameObjects.Container): void {
        this.board = this.scene.add.container();
        container.add(this.board);
        this.redraw();
    }

    private text(x: number, y: number, value: string, size: number, color: string, width: number): GameObjects.Text {
        const label = this.scene.add.text(x, y, value, {
            fontFamily: UI_FONT, fontSize: `${size}px`, color, align: 'center', wordWrap: { width },
        }).setOrigin(0.5);
        this.board.add(label);
        return label;
    }

    private card(name: string, x: number, y: number, width: number, height: number, value: string, select: () => void): Card {
        const paper = this.scene.add.rectangle(x, y, width, height, 0xf6e9ce)
            .setStrokeStyle(2, 0xb18a61).setInteractive({ cursor: 'var(--cursor-action)' }).setName(name);
        paper.on('pointerdown', select);
        this.board.add(paper);
        const label = this.text(x, y, value, this.mobile ? 33 : 26, '#39231a', width - 28);
        // Длинное показание ужимаем шрифтом, чтобы оно целиком лежало на карточке.
        for (let size = this.mobile ? 32 : 25; size >= (this.mobile ? 25 : 18) && label.height > height - 14; size--) label.setFontSize(size);
        return { paper, label };
    }

    private redraw(): void {
        this.board.removeAll(true);
        const s = this.scene;
        this.board.add(s.add.rectangle(0, this.mobile ? -333 : -315, this.mobile ? 1300 : 960, this.mobile ? 142 : 102, 0x492921).setStrokeStyle(2, 0xb18a61));
        this.text(0, this.mobile ? -367 : -336, t('deduce.title'), this.mobile ? 46 : 39, UI_GOLD, this.mobile ? 1250 : 920);
        this.text(0, this.mobile ? -308 : -294, t(`deduce.${this.stage}.instruction`), this.mobile ? 31 : 24, '#ffe4b2', this.mobile ? 1250 : 920);

        if (this.stage === 'timeline') this.drawTimeline();
        else if (this.stage === 'route') this.drawRoute();
        else this.drawEvidence();

        this.board.add(s.add.rectangle(0, 232, this.mobile ? 1300 : 1040, 94, 0x492921).setStrokeStyle(2, 0xb18a61));
        this.feedback = this.text(0, 232, t(`deduce.${this.stage}.ready`), this.mobile ? 31 : 25, '#fff3d4', this.mobile ? 1250 : 990);
        puzzleButton(this.board, 0, this.mobile ? 345 : 335, this.mobile ? 660 : 372, this.mobile ? 105 : 68, t(`deduce.${this.stage}.submit`), 27, 'deduce-go', () => this.check());
    }

    private drawTimeline(): void {
        const s = this.scene;
        this.board.add(s.add.rectangle(0, -157, 580, 7, 0x963c3b));
        const slots: { moment: typeof MOMENTS[number]; slot: Card }[] = [];
        MOMENTS.forEach((moment, index) => {
            const x = index === 0 ? (this.mobile ? -328 : -280) : (this.mobile ? 328 : 280);
            const slot = this.card(`deduce-slot-${moment}`, x, -157, this.mobile ? 620 : 450, this.mobile ? 162 : 138, '', () => {
                this.activeMoment = moment;
                refresh();
            });
            slots.push({ moment, slot });
        });

        const cards = WITNESSES.map((witness, index) => {
            const card = this.card(`deduce-witness-${witness}`, this.cardX[index], this.mobile ? 54 : 47, this.mobile ? 415 : 336, this.mobile ? 210 : 188, t(`deduce.witness.${witness}`), () => {
                this.timeline = assignWitness(this.timeline, this.activeMoment, witness);
                const other = this.activeMoment === 'earlier' ? 'later' : 'earlier';
                if (!this.timeline[other]) this.activeMoment = other;
                this.feedback.setText(t('deduce.timeline.ready'));
                refresh();
            });
            return { witness, card };
        });

        function marker(moment: typeof MOMENTS[number]): string { return moment === 'earlier' ? '23:50' : '23:59'; }
        const refresh = () => {
            for (const { moment, slot } of slots) {
                const witness = this.timeline[moment];
                const heading = moment === this.activeMoment ? `▶ ${marker(moment)}` : marker(moment);
                slot.label.setText([heading, t(witness ? `deduce.witness.${witness}.name` : 'deduce.timeline.empty')]);
                showSelection(slot, moment === this.activeMoment);
            }
            for (const { witness, card } of cards) showSelection(card, Object.values(this.timeline).includes(witness));
        };
        refresh();
    }

    private drawEvidence(): void {
        this.board.add(this.scene.add.rectangle(0, -180, this.mobile ? 1300 : 1040, 91, 0x492921).setStrokeStyle(2, 0xb18a61));
        this.text(0, -180, t('deduce.evidence.timeline'), this.mobile ? 31 : 25, '#fff3d4', this.mobile ? 1250 : 980);
        const clues = DEDUCTION_CLUES.filter(clue => this.services.state.hasClue(clue));
        const cards = clues.map((clue, index) => ({
            clue,
            card: this.card(`deduce-card-${clue}`, this.cardX[index % 3], -59 + Math.floor(index / 3) * 112, this.mobile ? 415 : 336, this.mobile ? 106 : 94,
                t(`clue.${clue}.title`), () => {
                    if (this.picked.includes(clue)) this.picked = this.picked.filter(selected => selected !== clue);
                    else this.picked = [...this.picked.slice(-1), clue];
                    this.feedback.setText(this.picked.includes(clue) ? t(`deduce.evidence.${clue}`) : t('deduce.evidence.ready'));
                    refresh();
                }),
        }));

        const refresh = () => {
            for (const { clue, card } of cards) {
                const selected = this.picked.includes(clue);
                showSelection(card, selected);
                card.label.setText(`${selected ? '✓ ' : ''}${t(`clue.${clue}.title`)}`);
            }
        };
        refresh();
    }

    private drawRoute(): void {
        const places = ['Ворота', 'Окно купе', 'Склад', 'Ёлка', 'Вагон-ресторан'];
        this.text(0, -181, 'Мука на лапках появилась до встречи со Светой. У стремянки беглец уже нёс мешок. Куда он побежал дальше?', this.mobile ? 32 : 26, '#fff3d4', this.mobile ? 1250 : 920);
        this.text(0, -72, this.route.map(i => places[i]).join('   →   ') || '…   →   …   →   …', this.mobile ? 39 : 31, UI_GOLD, this.mobile ? 1250 : 1000);
        places.forEach((place, i) => {
            const x = i < 3 ? this.cardX[i] : (i - 3.5) * (this.mobile ? 438 : 360);
            const card = this.card('deduce-place-' + i, x, i < 3 ? 17 : 122, this.mobile ? 415 : 325, this.mobile ? 100 : 78, place, () => {
                if (this.route.includes(i)) this.route = this.route.filter(n => n !== i);
                else if (this.route.length < 3) this.route.push(i);
                this.redraw();
            });
            showSelection(card, this.route.includes(i));
        });
    }

    private check(): void {
        if (this.stage === 'timeline') {
            const result = checkTimeline(this.timeline);
            if (result !== 'ok') { this.feedback.setText(t(`deduce.timeline.${result}`)); return; }
            this.stage = 'evidence';
            this.redraw();
            return;
        }
        if (this.stage === 'evidence') {
            const result = checkCatEvidence(this.picked);
            if (result !== 'ok') { this.feedback.setText(t(`deduce.evidence.${result}`)); return; }
            this.stage = 'route';
            this.redraw();
            return;
        }
        if (this.route.join() !== '2,3,0') {
            this.feedback.setText(this.route.length < 3 ? 'Выбери три места.' : 'Сверь следы в муке и рассказ Светы. У окна купе была другая тень.');
            return;
        }
        this.stage = 'solved';
        this.services.sfx('sfx_solve');
        this.solve();
    }
}
