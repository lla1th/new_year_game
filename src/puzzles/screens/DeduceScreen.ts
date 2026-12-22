import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { boxText, INK, zone, type Zone } from './fullScene';
import { puzzleButton } from './puzzleStyle';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import type { ClueId } from '../../game/data/types';
import { assignWitness, checkCatEvidence, checkRoute, checkTimeline, DEDUCTION_CLUES, MOMENTS, PLACES, WITNESSES, type Timeline } from '../logic/deduce';

const t = (key: string) => getGameData()?.texts.t(key) ?? key;
/** Светящийся экран театра теней: заголовок, задание и места для ответа. */
const TITLE = zone(10, 90, 17, 22.5), TASK = zone(10, 90, 22.5, 29);
const SCREEN = { top: 326, bottom: 556 };
/** Карточки стоят на полке перед экраном. */
const SHELF = { cy: 676, height: 204, left: 84, right: 1836 };
const FEEDBACK = zone(5, 63, 82, 94);
const LIGHT = { color: '#ffe9bd' };

interface Card {
    paper: GameObjects.Rectangle;
    label: ReturnType<typeof boxText>;
}

function showSelection(card: Card, selected: boolean): void {
    card.paper.setFillStyle(selected ? 0xffe08a : 0xfff3d6);
    card.paper.setStrokeStyle(selected ? 7 : 3, selected ? 0x963c3b : 0x8a5a32);
}

/** P-DEDUCE: place timed witness accounts, then connect a cat trace with an identification clue. */
export class DeduceScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'pz_deduce_bg';
    private timeline: Timeline = {};
    private activeMoment: typeof MOMENTS[number] = 'earlier';
    private stage: 'timeline' | 'evidence' | 'route' | 'solved' = 'timeline';
    private route: number[] = [];
    private picked: ClueId[] = [];
    private board: GameObjects.Container;
    private feedback: ReturnType<typeof boxText>;

    isSolved(): boolean { return this.stage === 'solved'; }

    create(container: GameObjects.Container): void {
        this.board = this.scene.add.container();
        container.add(this.board);
        this.redraw();
    }

    private card(name: string, x: number, y: number, width: number, height: number, value: string, select?: () => void): Card {
        const paper = this.scene.add.rectangle(x, y, width, height, 0xfff3d6).setStrokeStyle(3, 0x8a5a32).setName(name);
        if (select) paper.setInteractive({ cursor: 'var(--cursor-action)' }).on('pointerdown', select);
        this.board.add([this.scene.add.rectangle(x + 6, y + 9, width, height, 0x2a160d, .45), paper]);
        // Длинное показание ужимаем шрифтом, чтобы оно целиком лежало на карточке.
        const area: Zone = { x: x - width / 2 + 14, y: y - height / 2 + 8, w: width - 28, h: height - 16, cx: x, cy: y };
        const label = boxText(this.board, area, 34);
        label.set(value);
        return { paper, label };
    }

    /** Ряд карточек на полке во всю её ширину. */
    private shelf<T>(items: readonly T[], maxWidth: number, make: (item: T, x: number, width: number, index: number) => Card): Card[] {
        const step = Math.min(maxWidth + 26, (SHELF.right - SHELF.left + 26) / items.length);
        return items.map((item, i) => make(item, 960 + (i - (items.length - 1) / 2) * step, step - 26, i));
    }

    /** Ответ на экране: пустые места по порядку, между ними стрелка или нить. */
    private answer(values: readonly (string | undefined)[], arrow: boolean, width: number): void {
        const y = (SCREEN.top + SCREEN.bottom) / 2 + 26;
        const step = width + 90;
        const x = (i: number) => 960 + (i - (values.length - 1) / 2) * step;
        values.forEach((value, i) => {
            if (i) boxText(this.board, { ...TITLE, x: 0, w: 90, h: 70, cx: x(i) - step / 2, cy: y }, 52).set(arrow ? '→' : '+');
            const place = this.card('', x(i), y, width, 128, value ?? '…');
            place.paper.setAlpha(value ? 1 : .55);
        });
    }

    private redraw(): void {
        this.board.removeAll(true);
        boxText(this.board, TITLE, 46, { ...INK, fontStyle: 'bold' }).set(t('deduce.title'));
        boxText(this.board, TASK, 34).set(t(`deduce.${this.stage}.instruction`));
        this.feedback = boxText(this.board, FEEDBACK, 33, LIGHT);
        this.feedback.set(t(`deduce.${this.stage}.ready`));
        puzzleButton(this.board, 1530, 950, 520, 120, t(`deduce.${this.stage}.submit`), 36, 'deduce-go', () => this.check());

        if (this.stage === 'timeline') this.drawTimeline();
        else if (this.stage === 'route') this.drawRoute();
        else this.drawEvidence();
    }

    private drawTimeline(): void {
        const y = (SCREEN.top + SCREEN.bottom) / 2;
        this.board.add(this.scene.add.rectangle(960, y, 580, 9, 0x963c3b));
        const slots = MOMENTS.map((moment, index) => ({
            moment,
            slot: this.card(`deduce-slot-${moment}`, index === 0 ? 560 : 1360, y, 660, 186, '', () => {
                this.activeMoment = moment;
                refresh();
            }),
        }));
        const cards = this.shelf(WITNESSES, 560, (witness, x, width) => this.card(`deduce-witness-${witness}`, x, SHELF.cy, width, SHELF.height, t(`deduce.witness.${witness}`), () => {
            this.timeline = assignWitness(this.timeline, this.activeMoment, witness);
            const other = this.activeMoment === 'earlier' ? 'later' : 'earlier';
            if (!this.timeline[other]) this.activeMoment = other;
            this.feedback.set(t('deduce.timeline.ready'));
            refresh();
        }));

        const refresh = () => {
            for (const { moment, slot } of slots) {
                const witness = this.timeline[moment];
                const time = moment === 'earlier' ? '23:50' : '23:59';
                slot.label.set(`${moment === this.activeMoment ? '▶ ' : ''}${time}\n${t(witness ? `deduce.witness.${witness}.name` : 'deduce.timeline.empty')}`);
                showSelection(slot, moment === this.activeMoment);
            }
            cards.forEach((card, i) => showSelection(card, Object.values(this.timeline).includes(WITNESSES[i])));
        };
        refresh();
    }

    private drawEvidence(): void {
        const facts = boxText(this.board, zone(10, 90, 28, 35.5), 32);
        facts.set(t('deduce.evidence.timeline'));
        this.answer([0, 1].map(i => this.picked[i] && t(`clue.${this.picked[i]}.title`)), false, 560);
        const clues = DEDUCTION_CLUES.filter(clue => this.services.state.hasClue(clue));
        this.shelf(clues, 400, (clue, x, width) => {
            const card = this.card(`deduce-card-${clue}`, x, SHELF.cy, width, SHELF.height, t(`clue.${clue}.title`), () => {
                const add = !this.picked.includes(clue);
                this.picked = add ? [...this.picked.slice(-1), clue] : this.picked.filter(selected => selected !== clue);
                this.redraw();
                this.feedback.set(t(add ? `deduce.evidence.${clue}` : 'deduce.evidence.ready'));
            });
            showSelection(card, this.picked.includes(clue));
            return card;
        });
    }

    private drawRoute(): void {
        boxText(this.board, zone(10, 90, 28, 35.5), 32).set('Мука на лапках появилась до встречи со Светой. У стремянки беглец уже нёс мешок. Где его видели потом?');
        this.answer([0, 1, 2, 3].map(i => PLACES[this.route[i]]), true, 300);
        this.shelf(PLACES, 330, (place, x, width, i) => {
            const card = this.card('deduce-place-' + i, x, SHELF.cy, width, 150, place, () => {
                if (this.route.includes(i)) this.route = this.route.filter(n => n !== i);
                else if (this.route.length < 4) this.route.push(i);
                this.redraw();
            });
            showSelection(card, this.route.includes(i));
            return card;
        });
    }

    private check(): void {
        if (this.stage === 'timeline') {
            const result = checkTimeline(this.timeline);
            if (result !== 'ok') { this.feedback.set(t(`deduce.timeline.${result}`)); return; }
            this.stage = 'evidence';
            this.redraw();
            return;
        }
        if (this.stage === 'evidence') {
            const result = checkCatEvidence(this.picked);
            if (result !== 'ok') { this.feedback.set(t(`deduce.evidence.${result}`)); return; }
            this.stage = 'route';
            this.redraw();
            return;
        }
        const route = checkRoute(this.route);
        if (route !== 'ok') {
            this.feedback.set(route === 'incomplete' ? 'Выбери четыре места.' : 'Сверь следы в муке, рассказ Светы и слова Самоваровой. У окна купе была другая тень.');
            return;
        }
        this.stage = 'solved';
        this.services.sfx('sfx_solve');
        this.solve();
    }
}
