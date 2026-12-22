import { CARD_W, CARD_H, HALF_VIEW, STEP, canPlace, clampPan, fanPosition, HAND_SIZE, MOBILE_FIELD, mobileCardAt, mobileGrid, nextMobilePlacement, panRange, positionAt, type Position as Point } from '../logic/expressLayout';
import { Math as PMath, type GameObjects, type Input } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { UI_FONT } from '../../ui/canvasTheme';
import { puzzleButton } from './puzzleStyle';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { activeRecords, CASE_CLUES, CONNECTIONS, findConnection, isCaseProven, records, stageOf, toggleThread, versionAgainst, VERSIONS, visitsOpen, type BoardNode } from '../logic/expressBoard';
import { flagOf, noteFor, TOPICS, type SuspectId } from '../logic/case';
import { localPointer } from './mobileLayout';
import { checkVisits } from '../logic/visits';
import { drawVisits, type VisitOrder } from './visitsPage';

const t = (key: string) => getGameData()?.texts.t(key) ?? key;
const label = (id: BoardNode) => t(`express.board.card.${id}`);
const PAPER = '#f1dfb8';
const INK = '#39231a';

type Page = 'board' | 'connections' | 'visits';

type Card = { text: GameObjects.Text; source: GameObjects.Text; pin: GameObjects.Arc };

/** A connection records a conclusion. Flags keep the board intact after leaving the restaurant. */
export class VerdictScreen extends OverlayScreen {
    readonly closeStyle = { color: PAPER, backgroundColor: '#482a20', stroke: '#482a20', strokeThickness: 0 };
    private root!: GameObjects.Container;
    private content!: GameObjects.Container;
    private strings?: GameObjects.Graphics;
    private summary?: GameObjects.Container;
    private actions?: GameObjects.Container;
    private message?: GameObjects.Text;
    private cards = new Map<BoardNode, Card>();
    private selected: BoardNode | null = null;
    private hand?: GameObjects.Container;
    private handPage = 0;
    private drag?: { hand?: boolean; from?: BoardNode; start: Point; point: Point; scroll: number; moved: boolean; pin: boolean };
    private placing?: BoardNode;
    private ghost?: GameObjects.Text;
    private ghostSource?: GameObjects.Text;
    private overview?: GameObjects.Graphics;
    private onBoard = false;
    private busy = false;
    private touchCards = new Map<BoardNode, { paper: GameObjects.Rectangle; pin: GameObjects.Arc }>();
    private touchOrder: BoardNode[] = [];
    private touchGrid = mobileGrid(0);
    private touchActions?: GameObjects.Container;
    /** Thread being pulled by a finger. */
    private pull?: { pointer: number; from: BoardNode; start: Point; point: Point; moved: boolean; target?: BoardNode };
    /** «Протянуть нить» is pressed: the next tapped card gets the thread. */
    private threading = false;
    private mobileLinksPage = 0;
    private visits: VisitOrder = [];

    create(container: GameObjects.Container): void {
        this.root = container;
        this.handPage = 0;
        this.pull = undefined;
        this.threading = false;
        this.mobileLinksPage = 0;
        this.busy = false;
        this.selected = null;
        this.drag = undefined;
        container.add(this.scene.add.rectangle(0, 0, this.mobile ? 1366 : 1188, this.mobile ? 830 : 788, 0x3c211a, 0.76));
        if (!this.mobile) container.add(this.scene.add.rectangle(0, 28, 1146, 698, 0x462e23, 0.42).setStrokeStyle(2, 0xbd9252));
        if (!this.mobile) this.root.add(this.text(0, -350, t('express.board.title'), 39, 880));
        this.show('board');
        this.scene.events.on('update', this.scrollAtEdge, this);
        this.scene.input.on('wheel', this.wheel, this);
        this.scene.input.on('pointermove', this.move, this);
        this.scene.input.on('pointerup', this.release, this);
        this.scene.input.on('pointerupoutside', this.release, this);
        this.scene.events.once('shutdown', () => {
            this.scene.events.off('update', this.scrollAtEdge, this);
            this.scene.input.off('wheel', this.wheel, this);
            this.scene.input.off('pointermove', this.move, this);
            this.scene.input.off('pointerup', this.release, this);
            this.scene.input.off('pointerupoutside', this.release, this);
        });
    }

    private text(x: number, y: number, value: string, size: number, width: number, color = PAPER): GameObjects.Text {
        return this.scene.add.text(x, y, value, {
            fontFamily: UI_FONT, fontSize: `${size}px`, color, align: 'center', wordWrap: { width },
        }).setOrigin(0.5);
    }

    private button(x: number, y: number, value: string, width: number, name: string, action: () => void, enabled = true): GameObjects.Text {
        const button = puzzleButton(this.content, x, y, width, 46, value, 23, name, () => { if (!this.busy && !this.drag?.hand) action(); }, 'pointerup');
        button.setState(enabled);
        return button.caption;
    }

    private show(page: Page, placing?: BoardNode): void {
        this.hand = undefined;
        this.onBoard = !this.mobile && page === 'board';
        this.placing = placing;
        this.ghost = undefined;
        this.content?.destroy();
        this.actions = undefined;
        this.selected = null;
        this.drag = undefined;
        this.pull = undefined;
        this.threading = false;
        this.touchCards.clear();
        this.cards.clear();
        this.strings = undefined;
        this.content = this.scene.add.container(0, 0);
        this.root.add(this.content);
        if (page === 'visits') {
            this.drawVisitsPage();
            return;
        }
        if (this.mobile) {
            if (page === 'board') this.drawMobileBoard();
            else this.drawMobileConnections();
            return;
        }
        if (page === 'board') this.drawBoard();
        else this.drawConnections();
    }

    private mobileButton(x: number, y: number, width: number, caption: string, name: string, press: () => void, enabled = true, height = 94) {
        const button = puzzleButton(this.content, x, y, width, height, caption, 33, name, () => { if (!this.busy) press(); });
        button.setState(enabled);
        return button;
    }

    /** Touch board: all records at once. Pull a thread from card to card with a finger; a tap opens the record. */
    private drawMobileBoard(): void {
        this.content.removeAll(true);
        this.touchCards.clear();
        this.touchActions = undefined;
        this.touchOrder = this.shownRecords();
        this.touchGrid = mobileGrid(this.touchOrder.length);
        const { width, height, cells } = this.touchGrid;
        const papers: GameObjects.GameObject[] = [];
        const captions: GameObjects.GameObject[] = [];
        const pins: GameObjects.GameObject[] = [];
        this.touchOrder.forEach((id, i) => {
            const { x, y } = cells[i];
            const paper = this.scene.add.rectangle(x, y, width, height, 0xf6e6c6)
                .setName(`verdict-node-${id}`).setInteractive({ cursor: 'var(--cursor-action)' });
            paper.on('pointerdown', (pointer: Input.Pointer) => {
                if (this.busy || this.pull) return;
                const point = this.local(pointer);
                this.pull = { pointer: pointer.id, from: id, start: point, point, moved: false };
            });
            const caption = this.text(x, y + 4, label(id), 34, width - 14, INK);
            for (let size = 33; size >= 24 && (caption.height > height - 12 || caption.width > width - 8); size--) caption.setFontSize(size);
            const pin = this.scene.add.circle(x, y - height / 2, 9, 0xab7844).setStrokeStyle(3, 0x422719);
            this.touchCards.set(id, { paper, pin });
            papers.push(paper);
            captions.push(caption);
            pins.push(pin);
        });
        this.strings = this.scene.add.graphics();
        this.content.add([...papers, this.strings, ...captions, ...pins]);
        if (!this.touchOrder.length) this.content.add(this.text(0, -140, t('express.board.touch.empty'), 38, 1100));
        this.content.add(this.scene.add.rectangle(0, 220, 1340, 160, 0x241413, 0.62));
        this.message = this.text(0, 220, '', 32, 1300);
        this.mobileSelection();
    }

    /** Text of the lower strip, shrunk only when a long testimony needs it. */
    private setMessage(value: string): void {
        const { message } = this;
        if (!message) return;
        message.setText(value);
        if (!this.mobile) return;
        message.setFontSize(32);
        for (let size = 31; size >= 26 && message.height > 150; size--) message.setFontSize(size);
    }

    /** Lower strip and buttons for the selected card. */
    private mobileSelection(): void {
        const { state } = this.services;
        if (this.message && !this.message.parentContainer) this.content.add(this.message);
        const id = this.selected;
        const topic = TOPICS.find(item => item.record === id);
        const clue = CASE_CLUES.find(c => c === id);
        this.setMessage(!id ? `${this.question()}\n${t('express.board.touch.start')}` : this.threading ? t('express.board.touch.pick').replace('{card}', label(id))
            : `${t(`express.board.source.${id}`)}\n${topic ? t(`express.answer.${id}`) : t(`clue.${id}.text`)}`);
        this.touchActions?.destroy();
        const actions = this.touchActions = this.scene.add.container(0, 0);
        this.content.add(actions);
        const button = (x: number, width: number, caption: string, name: string, press: () => void, lit = false) =>
            puzzleButton(actions, x, 360, width, 104, caption, 32, name, () => { if (!this.busy && !this.pull) press(); }).setState(true, lit);
        const count = CONNECTIONS.filter(edge => state.hasFlag(edge.flag)).length;
        button(-545, 250, `${t('express.board.link.count')} ${count}`, 'verdict-connections', () => this.show('connections'));
        if (id) {
            button(-220, 380, t(this.threading ? 'express.board.cancel' : 'express.board.touch.thread'), 'verdict-thread', () => {
                this.threading = !this.threading;
                this.mobileSelection();
            }, this.threading);
        }
        const suspect = this.accusable(id);
        if (suspect) button(145, 330, t('express.board.link.accuse'), 'verdict-accuse', () => void this.accuse(suspect), true);
        else if (clue) button(145, 330, t('express.board.link.review'), 'verdict-review', () => void this.review(clue));
        if (visitsOpen(state)) button(495, 350, t('express.board.visits'), 'verdict-visits', () => this.show('visits'), true);
        if (isCaseProven(state) && !state.hasFlag('EXPRESS_VERDICT')) {
            button(495, 350, t('express.board.link.explain'), 'verdict-go', () => this.finishCase(), true);
        }
        this.drawTouchThreads();
    }

    private touchTarget(): BoardNode | undefined {
        const { pull } = this;
        if (!pull?.moved) return;
        const id = this.touchOrder[mobileCardAt(this.touchGrid, pull.point, 16)];
        return id === pull.from ? undefined : id;
    }

    private drawTouchThreads(): void {
        const { state } = this.services;
        const strings = this.strings;
        if (!strings) return;
        const { pull } = this;
        const target = this.touchTarget();
        const active = pull?.moved ? pull.from : this.selected;
        const linked = new Set<BoardNode>();
        strings.clear();
        const pin = (id: BoardNode): Point | undefined => this.touchCards.get(id)?.pin;
        const thread = (from: BoardNode, to: BoardNode, color: number) => {
            const a = pin(from), b = pin(to);
            if (!a || !b) return;
            const focus = active === from || active === to;
            if (focus) linked.add(active === from ? to : from);
            this.drawTouchString(a, b, color, active && !focus ? 0.22 : 1);
        };
        for (const [from, to] of state.expressThreads) thread(from, to, 0xff5b47);
        for (const { flag, pair: [from, to] } of VERSIONS) if (state.hasFlag(flag)) thread(from, to, 0xffb347);
        for (const { flag, pair: [from, to] } of CONNECTIONS) if (state.hasFlag(flag)) thread(from, to, 0x59cf9f);
        if (pull?.moved) {
            const end = target ? pin(target)! : {
                x: Math.max(MOBILE_FIELD.left, Math.min(MOBILE_FIELD.right, pull.point.x)),
                y: Math.max(MOBILE_FIELD.top, Math.min(MOBILE_FIELD.bottom, pull.point.y)),
            };
            this.drawTouchString(pin(pull.from)!, end, 0xffe08a, 1);
        }
        for (const [id, { paper, pin: dot }] of this.touchCards) {
            const lit = id === active || id === target;
            const witness = TOPICS.some(topic => topic.record === id);
            paper.setFillStyle(lit ? 0xffe08a : witness ? 0xbce6da : 0xf6e6c6)
                .setStrokeStyle(lit ? 6 : linked.has(id) ? 5 : 2, lit ? 0x963c3b : linked.has(id) ? 0xf9bd57 : 0xb78a52);
            dot.setFillStyle(lit || linked.has(id) ? 0xf9bd57 : 0xab7844);
        }
    }

    /** A slack thread: the arc keeps threads of one row from running through the pins between their ends. */
    private drawTouchString(a: Point, b: Point, color: number, alpha: number): void {
        const bend = Math.abs(a.y - b.y) < 20 ? -Math.min(52, 26 + Math.abs(a.x - b.x) * .03) : 0;
        const side = Math.abs(a.x - b.x) < 20 ? 60 : 0;
        const points = Array.from({ length: 21 }, (_, i) => {
            const p = i / 20;
            const lift = 4 * p * (1 - p);
            return new PMath.Vector2(a.x + (b.x - a.x) * p + side * lift, a.y + (b.y - a.y) * p + bend * lift);
        });
        this.strings?.lineStyle(11, 0x2b1712, 0.5 * alpha).strokePoints(points);
        this.strings?.lineStyle(6, color, alpha).strokePoints(points);
    }

    private pullMove(pointer: Input.Pointer): void {
        const { pull } = this;
        if (!pull || pointer.id !== pull.pointer || this.busy) return;
        pull.point = this.local(pointer);
        if (!pull.moved && Math.hypot(pull.point.x - pull.start.x, pull.point.y - pull.start.y) < 24) return;
        const first = !pull.moved;
        pull.moved = true;
        const target = this.touchTarget();
        // The finger hides the card, so its name is repeated in the lower strip.
        if (first || target !== pull.target) this.setMessage(`${label(pull.from)}   →   ${target ? label(target) : '…'}`);
        pull.target = target;
        this.drawTouchThreads();
    }

    private pullEnd(pointer: Input.Pointer): void {
        const { pull } = this;
        if (!pull || pointer.id !== pull.pointer) return;
        pull.point = this.local(pointer);
        const target = this.touchTarget();
        this.pull = undefined;
        if (this.busy) return;
        if (pull.moved) {
            if (target) void this.connect(pull.from, target);
            else this.mobileSelection();
            return;
        }
        if (this.threading && this.selected && this.selected !== pull.from) {
            void this.connect(this.selected, pull.from);
            return;
        }
        this.threading = false;
        this.selected = this.selected === pull.from ? null : pull.from;
        this.mobileSelection();
    }

    private drawMobileConnections(): void {
        this.content.removeAll(true);
        const entries = CONNECTIONS.filter(edge => this.services.state.hasFlag(edge.flag));
        const pages = Math.max(1, Math.ceil(entries.length / 2));
        this.mobileLinksPage = Math.min(this.mobileLinksPage, pages - 1);
        this.content.add(this.text(0, -300, t('express.board.connections'), 38, 1250));
        entries.slice(this.mobileLinksPage * 2, this.mobileLinksPage * 2 + 2).forEach(({ conclusion, pair }, i) => {
            const y = -164 + 233 * i;
            this.content.add(this.scene.add.rectangle(0, y, 1285, 210, 0x492921).setStrokeStyle(2, 0xbd9252));
            this.content.add(this.text(0, y - 58, `${label(pair[0])} · ${label(pair[1])}`, 34, 1230, '#f5cb91'));
            this.content.add(this.text(0, y + 34, t(`express.link.${conclusion}.result`), 31, 1230));
        });
        this.mobileButton(-470, 343, 212, '←', 'verdict-links-prev', () => { this.mobileLinksPage--; this.drawMobileConnections(); }, this.mobileLinksPage > 0);
        this.content.add(this.text(-225, 343, `${this.mobileLinksPage + 1} / ${pages}`, 32, 180));
        this.mobileButton(0, 343, 212, '→', 'verdict-links-next', () => { this.mobileLinksPage++; this.drawMobileConnections(); }, this.mobileLinksPage + 1 < pages);
        this.mobileButton(415, 343, 455, t('express.board.link.back'), 'verdict-back', () => this.show('board'));
    }

    private drawBoard(): void {
        const { state } = this.services;
        const layout = state.expressBoard;
        const pending = this.shownRecords().filter(id => !layout.some(card => card.id === id)).length;
        this.content.add(this.text(0, -290, t('express.board.link.instructions'), 21, 920));
        for (const dir of [-1, 1]) {
            this.button(dir * 520, -290, dir < 0 ? '←' : '→', 78, dir < 0 ? 'verdict-left' : 'verdict-right',
                () => this.pan((Math.round(state.expressScroll / STEP) + dir) * STEP));
        }
        const field = this.scene.add.rectangle(0, -20, HALF_VIEW * 2, 480, 0x321908, 0.12)
            .setInteractive({ cursor: 'var(--cursor-grab)' }).setName('verdict-field');
        field.on('pointerdown', (pointer: Input.Pointer) => {
            if (this.busy) return;
            const start = this.local(pointer);
            const from = this.placing ? undefined : this.at(start);
            const pin = !!from && Math.abs(start.y - this.cards.get(from)!.pin.y) < 14;
            this.drag = { from, start, point: start, moved: false, scroll: state.expressScroll, pin };
        });
        this.strings = this.scene.add.graphics();
        this.overview = this.scene.add.graphics();
        this.content.add([field, this.strings, this.overview]);
        if (!layout.length && !this.placing) this.content.add(this.text(0, -40, t('express.board.empty'), 30, 740));
        layout.forEach(({ id, x, y }) => {
            const card = this.text(x, y, label(id), 25, CARD_W - 16, INK).setName(`verdict-node-${id}`);
            const source = this.text(x, y + 17, t(`express.board.source.${id}`), 19, CARD_W - 14, '#694933')
                .setName(`verdict-source-${id}`);
            for (const [line, size] of [[card, 25], [source, 19]] as const) {
                for (let font = size; font > 15 && (line.height > size * 1.5 || line.width > CARD_W - 16);) {
                    line.setFontSize(--font);
                }
            }
            card.setPadding(0, 13, 0, 0).setFixedSize(CARD_W, CARD_H);
            source.setFixedSize(CARD_W, 28);
            const pin = this.scene.add.circle(x, y + (y < -20 ? 40 : -40), 7, 0xab7844).setStrokeStyle(2, 0x422719);
            this.cards.set(id, { text: card, source, pin });
            this.content.add([card, source, pin]);
        });
        this.ghost = this.text(0, 0, '', 23, CARD_W, INK).setFixedSize(CARD_W, CARD_H)
            .setPadding(0, 14, 0, 0).setAlpha(0.95).setVisible(false);
        this.ghostSource = this.text(0, 0, '', 18, CARD_W - 8, '#694933').setVisible(false);
        this.content.add([this.ghost, this.ghostSource]);
        this.message = this.text(0, 263, '', 20, 1090);
        this.content.add(this.message);
        this.button(-425, 323, t('express.board.notebook') + (pending ? `  +${pending}` : ''), 260,
            'verdict-notebook', () => this.openHand(0));
        const count = CONNECTIONS.filter(edge => state.hasFlag(edge.flag)).length;
        this.summary = this.scene.add.container(0, 0);
        this.content.add(this.summary);
        if (count) puzzleButton(this.summary, -147, 323, 245, 46, t('express.board.link.count') + ' ' + count, 23,
            'verdict-connections', () => { if (!this.busy && !this.drag?.hand) this.show('connections'); }, 'pointerup').caption.setName('verdict-count');
        this.refresh();
        this.selection();
    }

    private selection(): void {
        const { state } = this.services;
        this.actions?.destroy();
        this.actions = this.scene.add.container(0, 0);
        this.content.add(this.actions);
        const id = this.selected;
        this.summary?.setVisible(!id || !state.hasSeenTalk(id));
        if (this.placing) {
            this.message?.setText(t('express.board.place') + ' «' + label(this.placing) + '»');
            puzzleButton(this.actions, 418, 323, 260, 46, t('express.board.cancel'), 21, 'verdict-cancel',
                () => { if (!this.drag?.hand) this.show('board'); }, 'pointerup');
            return;
        }
        if (!id) {
            this.message?.setText(`${this.question()}\n${t('express.board.link.start')}`);
            if (visitsOpen(state)) {
                puzzleButton(this.actions, 333, 323, 415, 46, t('express.board.visits'), 23, 'verdict-visits', () => this.show('visits'), 'pointerup');
            }
            if (isCaseProven(state) && !state.hasFlag('EXPRESS_VERDICT')) {
                puzzleButton(this.actions, 333, 323, 415, 46, t('express.board.link.explain'), 23, 'verdict-go', () => this.finishCase(), 'pointerup');
            }
            return;
        }
        const topic = TOPICS.find(item => item.record === id);
        const detail = topic ? t(`express.answer.${id}`) : id === 'TIME_STOPPED'
            ? t('express.link.time.result') : t(`clue.${id}.text`);
        this.message?.setText(detail);
        if (state.hasSeenTalk(id)) {
            puzzleButton(this.actions, -147, 323, 245, 46, t('express.board.reread'), 21, 'verdict-reread',
                () => this.message?.setText(t(`express.answer.${id}`)), 'pointerup');
        }
        const action = (x: number, title: string, key: string, fn: () => void) =>
            puzzleButton(this.actions!, x, 323, 260, 46, title, 21, key, () => { if (!this.busy) fn(); }, 'pointerup');
        action(135, t('express.board.remove'), 'verdict-remove', () => {
            state.expressBoard = state.expressBoard.filter(item => item.id !== id);
            state.expressScroll = clampPan(state.expressBoard, state.expressScroll);
            this.saveLayout();
        });
        const clue = CASE_CLUES.find(c => c === id);
        const suspect = this.accusable(id);
        if (suspect) action(418, t('express.board.link.accuse'), 'verdict-accuse', () => void this.accuse(suspect));
        else if (clue) action(418, t('express.board.link.review'), 'verdict-review', () => void this.review(clue));
    }

    /** Пока дело идёт, под рукой только нужные записи; раскрытое дело видно целиком. */
    private shownRecords(): BoardNode[] {
        const { state } = this.services;
        return isCaseProven(state) ? records(state) : activeRecords(state);
    }

    private question(): string {
        return t(`express.stage.${stageOf(flag => this.services.state.hasFlag(flag))}`);
    }

    private accusable(id: BoardNode | null): SuspectId | undefined {
        const { state } = this.services;
        const who = id && !state.hasFlag('EXPRESS_VERDICT') ? versionAgainst(state, id) : undefined;
        return who && !state.hasFlag(flagOf('ACCUSED', who)) ? who : undefined;
    }

    private drawVisitsPage(): void {
        const setMessage = drawVisits(this.content, {
            mobile: this.mobile, order: this.visits,
            change: order => { this.visits = order; this.services.sfx('sfx_click'); },
            submit: () => {
                if (this.busy) return;
                const result = checkVisits(this.visits);
                if (result === 'ok') void this.finishVisits();
                else setMessage(t(`express.visits.wrong.${result}`));
            },
            back: () => { if (!this.busy) this.show('board'); },
        });
    }

    private async finishVisits(): Promise<void> {
        const { state, progress, checkpoint, say, sfx } = this.services;
        this.busy = true;
        try {
            state.setFlag('EXPRESS_VISITS_DONE'); progress(); checkpoint();
            sfx('sfx_chime');
            await say('ksyusha', 'express.visits.result');
            if (!state.hasClue('CLUE_SNOWFLAKE')) await say('lekha', 'express.visits.lekha');
            if (this.root.active) this.show('board');
        } finally { this.busy = false; }
    }

    private saveLayout(): void {
        this.services.checkpoint();
        this.show('board');
    }

    private drawConnections(): void {
        const { state } = this.services;
        this.content.add(this.text(0, -284, t('express.board.connections'), 26, 1050));
        CONNECTIONS.filter(edge => state.hasFlag(edge.flag)).forEach(({ conclusion, pair }, i) => {
            const x = i % 2 ? 280 : -280;
            const y = -226 + Math.floor(i / 2) * 68;
            this.content.add(this.text(x, y, `${label(pair[0])} · ${label(pair[1])}`, 18, 535, '#f5cb91'));
            this.content.add(this.text(x, y + 29, t(`express.link.${conclusion}.result`), 17, 535));
        });
        this.button(0, 321, t('express.board.link.back'), 250, 'verdict-back', () => this.show('board'));
    }

    private openHand(page = this.handPage): void {
        const { state } = this.services;
        const pending = this.shownRecords().filter(id => !state.expressBoard.some(card => card.id === id));
        const pages = Math.max(1, Math.ceil(pending.length / HAND_SIZE));
        this.handPage = Math.max(0, Math.min(page, pages - 1));
        this.hand?.destroy();
        this.onBoard = false;
        this.ghost?.setVisible(false);
        this.ghostSource?.setVisible(false);
        const hand = this.scene.add.container(0, 0);
        this.hand = hand;
        this.content.add(hand);
        const shade = this.scene.add.rectangle(0, 20, 1140, 690, 0x241413, 0.87).setInteractive();
        shade.on('pointerdown', () => this.show('board'));
        hand.add(shade);
        hand.add(this.text(0, -260, t('express.board.notebook') + '  ·  ' + pending.length, 32, 980));
        hand.add(this.text(0, -205, t(pending.length ? 'express.board.take' : 'express.board.allPinned'), 23, 1020));
        const start = this.handPage * HAND_SIZE;
        const shown = pending.slice(start, start + HAND_SIZE);
        shown.forEach((id, i) => {
            const { x, y, angle } = fanPosition(i, shown.length);
            const paper = this.scene.add.container(x, y).setRotation(angle);
            hand.add(paper);
            const witness = TOPICS.some(topic => topic.record === id);
            const face = this.scene.add.rectangle(0, 0, 248, 304, witness ? 0xbce6da : 0xf6e6c6)
                .setStrokeStyle(2, 0xb78a52).setName(`verdict-add-${id}`).setInteractive({ cursor: 'var(--cursor-grab)' });
            const ruling = this.scene.add.graphics().lineStyle(1, 0x976e4b, 0.36);
            for (let line = 66; line <= 134; line += 22) ruling.lineBetween(-101, line, 101, line);
            // Leave a margin for the next sheet, including on touch screens without hover.
            const inset = i === shown.length - 1 ? 0 : -22;
            const title = this.text(inset, -64, label(id), 24, 174, INK);
            const source = this.text(inset, 18, t(`express.board.source.${id}`), 18, 158, '#71472d');
            const kind = id === 'TIME_STOPPED' ? 'deduction' : witness || id === 'CLUE_CRY_STATEMENT' ? 'statement' : 'entry';
            paper.add([
                this.scene.add.rectangle(4, 8, 254, 308, 0x140b08, 0.46), face, ruling,
                this.text(0, -126, t(`express.board.${kind}`), 16, 200, '#885433'),
                this.scene.add.rectangle(0, -106, 175, 2, 0xb68b57), title, source,
            ]);
            face.on('pointerover', () => {
                hand.bringToTop(paper);
                paper.setY(y - 25);
            });
            face.on('pointerout', () => {
                paper.setY(y);
                hand.moveTo(paper, i + 3);
            });
            face.on('pointerdown', (pointer: Input.Pointer) => {
                const point = this.local(pointer);
                this.show('board', id);
                this.drag = { hand: true, start: point, point, scroll: state.expressScroll, moved: false, pin: false };
            });
        });
        if (pages > 1) {
            for (const dir of [-1, 1]) {
                puzzleButton(hand, dir * 155, 316, 95, 48, dir < 0 ? '←' : '→', 25,
                    dir < 0 ? 'hand-prev' : 'hand-next', () => this.openHand(this.handPage + dir), 'pointerup')
                    .setState(this.handPage + dir >= 0 && this.handPage + dir < pages);
            }
            hand.add(this.text(0, 316, `${this.handPage + 1} / ${pages}`, 23, 150));
        }
        puzzleButton(hand, 425, 316, 236, 48, t('express.board.link.back'), 22, 'verdict-back', () => this.show('board'), 'pointerup');
    }

    private local(pointer: Input.Pointer): Point {
        return localPointer(this.root, pointer);
    }

    private pinPoint(id: BoardNode): Point {
        const { x, y } = this.cards.get(id)!.pin;
        return { x, y };
    }

    private at(point: Point, ignore?: BoardNode): BoardNode | undefined {
        for (const [id, { text }] of this.cards) {
            if (id !== ignore && Math.abs(text.x - point.x) <= CARD_W / 2 &&
                Math.abs(point.y - text.y) <= CARD_H / 2) return id;
        }
    }

    private pan(x: number): void {
        const { state } = this.services;
        state.expressScroll = clampPan(state.expressBoard, x);
        this.ghost?.setVisible(false);
        this.ghostSource?.setVisible(false);
        this.refresh();
    }

    private wheel(pointer: Input.Pointer, _objects: unknown[], dx: number, dy: number): void {
        if (!this.onBoard || this.busy) return;
        const point = this.local(pointer);
        if (Math.abs(point.x) > HALF_VIEW || Math.abs(point.y + 20) > 240) return;
        this.pan(this.services.state.expressScroll + (Math.abs(dx) > Math.abs(dy) ? dx : dy));
    }

    onClosed(): void {
        if (this.services.state.expressBoard.length) this.services.checkpoint();
    }

    private scrollAtEdge(_time: number, delta: number): void {
        const drag = this.drag;
        if (!drag?.moved || (!drag.from && !drag.hand) || this.busy) return;
        const { x, y } = drag.point;
        if (Math.abs(x) < HALF_VIEW - 42 || Math.abs(x) > HALF_VIEW + 30 || Math.abs(y + 20) > 240) return;
        const before = this.services.state.expressScroll;
        this.pan(before + Math.sign(x) * Math.min(delta, 50) * 0.6);
        this.preview(drag.point);
    }

    private move(pointer: Input.Pointer): void {
        if (this.mobile) { this.pullMove(pointer); return; }
        if (!this.onBoard || this.busy) return;
        const point = this.local(pointer);
        const drag = this.drag;
        if (drag) {
            drag.point = point;
            if (Math.hypot(point.x - drag.start.x, point.y - drag.start.y) > 9) drag.moved = true;
            if (drag.moved && !drag.from && !drag.hand) {
                this.pan(drag.scroll + drag.start.x - point.x);
                return;
            }
        }
        this.preview(point);
        if (drag) this.refresh();
    }

    private placement(id: BoardNode, point: Point) {
        const { state } = this.services;
        return { id, ...positionAt(point, state.expressScroll) };
    }

    private preview(point: Point): void {
        const drag = this.drag;
        const id = this.placing ?? (drag?.moved && !drag.pin ? drag.from : undefined);
        const visible = !!id && Math.abs(point.x) <= HALF_VIEW && Math.abs(point.y + 20) <= 240 && (!!this.placing || !this.at(point, id));
        this.ghost?.setVisible(visible);
        this.ghostSource?.setVisible(visible);
        if (visible && id) {
            const { state } = this.services;
            const pos = this.placement(id, point);
            const ok = canPlace(state.expressBoard, pos);
            this.ghost?.setText(label(id)).setPosition(pos.x - state.expressScroll, pos.y)
                .setBackgroundColor(ok ? '#ffe59d' : '#f89783');
            this.ghostSource?.setText(t(`express.board.source.${id}`)).setPosition(pos.x - state.expressScroll, pos.y + 17);
        }
    }

    private release(pointer: Input.Pointer): void {
        if (this.mobile) { this.pullEnd(pointer); return; }
        const drag = this.drag;
        this.drag = undefined;
        if (!drag || this.busy) return;
        this.ghost?.setVisible(false);
        this.ghostSource?.setVisible(false);
        const point = this.local(pointer);
        const { state } = this.services;
        if (drag.hand && !drag.moved) return;
        if ((drag.moved && !drag.from && !drag.hand) || Math.abs(point.x) > HALF_VIEW || Math.abs(point.y + 20) > 240) {
            this.refresh();
            return;
        }
        const target = this.at(point, drag.moved ? drag.from : undefined);
        const id = this.placing ?? (drag.moved && !target && !drag.pin ? drag.from : undefined);
        if (id) {
            const item = this.placement(id, point);
            if (!canPlace(state.expressBoard, item)) {
                this.message?.setText(t('express.board.occupied'));
                this.refresh();
                return;
            }
            state.expressBoard = [...state.expressBoard.filter(card => card.id !== id), item];
            this.saveLayout();
            return;
        }
        if (drag.moved && drag.from) this.selected = drag.from;
        if (target && this.selected && target !== this.selected) {
            void this.connect(this.selected, target);
            return;
        }
        if (!drag.moved) this.selected = target === this.selected ? null : target ?? null;
        this.selection();
        this.refresh();
    }

    private refresh(): void {
        const { state } = this.services;
        const layout = state.expressBoard;
        const scroll = state.expressScroll;
        const { left, right } = panRange(layout);
        const scale = 1080 / (right - left + 2 * HALF_VIEW);
        const bar = this.overview!;
        bar.clear().fillStyle(0x26130e, 0.8).fillRoundedRect(-540, 221, 1080, 9, 4);
        bar.fillStyle(0xd0a76b, 0.65).fillRoundedRect(-540 + (scroll - left) * scale, 221, HALF_VIEW * 2 * scale, 9, 4);
        for (const item of layout) {
            const card = this.cards.get(item.id)!;
            const x = item.x - scroll;
            const start = Math.max(0, -HALF_VIEW - x + CARD_W / 2);
            const end = Math.min(CARD_W, HALF_VIEW - x + CARD_W / 2);
            for (const line of [card.text, card.source]) {
                line.setX(x).setVisible(end > start);
                if (end > start) line.setCrop(start, 0, end - start, line.height);
            }
            card.pin.setX(x).setVisible(Math.abs(x) < HALF_VIEW - 7);
            bar.fillStyle(item.id === this.selected ? 0xffc24d : 0xf3ddad)
                .fillCircle(-540 + (item.x - left + HALF_VIEW) * scale, 225, item.id === this.selected ? 5 : 3);
        }
        this.strings?.clear();
        const active = this.drag?.moved && this.drag.from ? this.drag.from : this.selected;
        const linked = new Set<BoardNode>();
        const thread = (a: BoardNode, b: BoardNode, color: number) => {
            if (!this.cards.has(a) || !this.cards.has(b)) return;
            const focus = active === a || active === b;
            if (focus) linked.add(active === a ? b : a);
            this.drawString(this.pinPoint(a), this.pinPoint(b), color, active && !focus ? 0.18 : 1);
        };
        for (const [from, to] of state.expressThreads) {
            thread(from, to, 0xff7763);
        }
        for (const { flag, pair: [from, to] } of VERSIONS) if (state.hasFlag(flag)) thread(from, to, 0xffb347);
        for (const { flag, pair: [from, to] } of CONNECTIONS) {
            if (!state.hasFlag(flag)) continue;
            thread(from, to, TOPICS.some(item => item.record === from) ? 0x87dcca : 0xf0bb71);
        }
        const drag = this.drag;
        if (drag?.moved && drag.from && (drag.pin || this.at(drag.point, drag.from))) {
            const tip = { x: drag.point.x, y: Math.min(214, Math.max(-255, drag.point.y)) };
            this.drawString(this.pinPoint(drag.from), tip, 0xf4dfa3, 0.85);
        }
        for (const [id, card] of this.cards) {
            card.text.setAlpha(active && active !== id && !linked.has(id) ? 0.72 : 1);
            card.source.setAlpha(card.text.alpha);
            card.text.setBackgroundColor(active === id ? '#ffe59d' : TOPICS.some(item => item.record === id) ? '#bce6da' : PAPER);
            card.pin.setFillStyle(active === id || linked.has(id) ? 0xf9bd57 : 0xab7844);
        }
    }

    private drawString(a: Point, b: Point, color: number, alpha: number): void {
        // Only draw the part of a thread inside the visible field.
        if (a.x > b.x) [a, b] = [b, a];
        if (b.x < -HALF_VIEW || a.x > HALF_VIEW) return;
        const along = (x: number) => ({ x, y: a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x) });
        if (a.x < -HALF_VIEW) a = along(-HALF_VIEW);
        if (b.x > HALF_VIEW) b = along(HALF_VIEW);
        this.strings?.lineStyle(7, 0x39251d, 0.55).lineBetween(a.x, a.y + 2, b.x, b.y + 2);
        this.strings?.lineStyle(4, color, alpha).lineBetween(a.x, a.y, b.x, b.y);
    }

    private async connect(from: BoardNode, to: BoardNode): Promise<void> {
        const { state, progress, checkpoint, say } = this.services;
        const result = findConnection(state, from, to);
        this.selected = null;
        this.threading = false;
        if (this.mobile) {
            // Threads belong to pinned cards on the desktop board, which shares the save.
            for (const id of [from, to]) {
                if (!state.expressBoard.some(card => card.id === id)) state.expressBoard = [...state.expressBoard, nextMobilePlacement(state.expressBoard, id)];
            }
        }
        if (this.mobile) this.drawMobileBoard(); else this.selection();
        if (result?.after && !state.hasFlag(result.after)) {
            this.setMessage(t('express.board.later'));
            if (!this.mobile) this.refresh();
            return;
        }
        if (!result) {
            const added = toggleThread(state.expressThreads, from, to);
            checkpoint();
            if (this.mobile) { this.drawTouchThreads(); this.services.sfx('sfx_click'); }
            this.setMessage(t(added ? 'express.board.draft' : 'express.board.unthread'));
            if (!this.mobile) this.refresh();
            return;
        }
        if (state.hasFlag(result.flag)) {
            this.setMessage(t(`express.link.${result.conclusion}.result`));
            if (!this.mobile) this.refresh();
            return;
        }
        this.busy = true;
        try {
            state.setFlag(result.flag);
            if (result.flag === 'EXPRESS_LINK_TIME') state.addClue('CLUE_WATCH_STOPPED');
            if (result.flag === 'EXPRESS_LINK_STAIN') state.addClue('CLUE_KETCHUP');
            progress(); checkpoint();
            this.show('board');
            const key = `express.link.${result.conclusion}`;
            this.setMessage(t(`${key}.result`));
            this.services.sfx('sfx_chime');
            await say('ksyusha', `${key}.result`);
            if (result.witness) await say(result.witness, `${key}.witness`);
            await say('lekha', `${key}.lekha`);
        } finally { this.busy = false; }
    }

    private async review(clue: typeof CASE_CLUES[number]): Promise<void> {
        this.busy = true;
        try {
            await this.services.say('lekha', `express.review.${clue}`);
        } finally { this.busy = false; }
    }

    private async accuse(id: SuspectId): Promise<void> {
        const { state, progress, say, note, checkpoint } = this.services;
        const flag = flagOf('ACCUSED', id);
        if (state.hasFlag('EXPRESS_VERDICT') || state.hasFlag(flag)) return;
        this.busy = true;
        try {
            state.setFlag(flag); progress(); checkpoint();
            await say(id, `express.verdict.offended.${id}`);
            await note(noteFor(id));
            if (this.root.active) this.show('board');
        } finally { this.busy = false; }
    }

    private finishCase(): void {
        const { state, progress, checkpoint } = this.services;
        if (this.busy || state.hasFlag('EXPRESS_VERDICT') || !isCaseProven(state)) return;
        state.setFlag('EXPRESS_VERDICT'); progress(); checkpoint();
        this.solve();
    }
}
