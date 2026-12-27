import { CARD_W, CARD_H, HALF_VIEW, STEP, canPlace, clampPan, HAND_SIZE, handPosition, MOBILE_FIELD, mobileCardAt, mobileGrid, nextMobilePlacement, panRange, positionAt, type Position as Point } from '../logic/expressLayout';
import { Math as PMath, type GameObjects, type Input } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { UI_FONT } from '../../ui/canvasTheme';
import { sprite } from './fullScene';
import { puzzleButton } from './puzzleStyle';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { activeRecords, CASE_CLUES, CONNECTIONS, findConnection, isCaseProven, records, stageOf, toggleThread, versionAgainst, VERSIONS, visitsOpen, type BoardNode } from '../logic/expressBoard';
import { flagOf, noteFor, TOPICS, type SuspectId } from '../logic/case';
import { localPointer } from './mobileLayout';
import { checkVisits } from '../logic/visits';
import { drawVisits, type VisitOrder } from './visitsPage';

const t = (key: string) => getGameData()?.texts.t(key) ?? key;
/** Пробка в крышке саквояжа и её увеличение на ПК: доска хранит карточки в своих координатах. */
const CORK = { x: 960, y: 504, scale: 1.19 };
/** Полоса пояснений над кармашками и кнопки в кармашках (от середины сцены). */
const STRIP = { y: 292, width: 1500, height: 112 };
const BUTTONS = { y: 415, height: 112, width: 356, x: [-560, -187, 187, 560] } as const;
const PAPERS = 'pz_verdict_cards';
/** Бумажка подсказывает, что это: 0 — листок из блокнота, 1 — снимок, 2 — билет или бланк, 3 — салфетка. */
const PAPER_OF: Partial<Record<BoardNode, number>> = {
    CLUE_SNAPSHOT: 1, CLUE_DINNER_TICKET: 2, CLUE_TEA_ORDER: 2, CLUE_SALT: 2, CLUE_STATION_TIME: 2, CLUE_PEACOCK_PROGRAM: 2,
    CLUE_NAPKIN: 3, CLUE_STAIN: 3, CLUE_WRAPPER: 3,
};
/** Кадр листа; у листка слева дырочки — текст правее; билет в кадре ниже остальных — его вытягиваем до размера карточки. */
function paperOf(id: BoardNode) {
    const frame = PAPER_OF[id] ?? 0;
    return { frame, shift: frame === 0 ? .045 : 0, tall: frame === 2 ? 1.22 : 1 };
}
const isStatement = (id: BoardNode) => id === 'CLUE_CRY_STATEMENT' || TOPICS.some(topic => topic.record === id);
const STATEMENT_TINT = 0xc4ece0;
const label = (id: BoardNode) => t(`express.board.card.${id}`);
const PAPER = '#f1dfb8';
const INK = '#39231a';

type Page = 'board' | 'connections' | 'visits';

type Card = { paper: GameObjects.Image; text: GameObjects.Text; source: GameObjects.Text; pin: GameObjects.Arc };

/** A connection records a conclusion. Flags keep the board intact after leaving the restaurant. */
export class VerdictScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'pz_verdict_bg';
    readonly art = [PAPERS];
    /** Координаты карточек; на телефоне совпадает со сценой. */
    private root!: GameObjects.Container;
    /** Подписи, кнопки и страницы: начало — середина сцены. */
    private stage!: GameObjects.Container;
    private panel!: GameObjects.Container;
    /** Подсветка выбранных и связанных карточек на ПК. */
    private marks?: GameObjects.Graphics;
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
    private ghost?: { box: GameObjects.Container; paper: GameObjects.Image; text: GameObjects.Text };
    private overview?: GameObjects.Graphics;
    private onBoard = false;
    private busy = false;
    private touchCards = new Map<BoardNode, { paper: GameObjects.Image; pin: GameObjects.Arc }>();
    private touchOrder: BoardNode[] = [];
    private touchGrid = mobileGrid(0);
    private touchActions?: GameObjects.Container;
    /** Thread being pulled by a finger. */
    private pull?: { pointer: number; from: BoardNode; start: Point; point: Point; moved: boolean; target?: BoardNode };
    /** «Протянуть нить» is pressed: the next tapped card gets the thread. */
    private threading = false;
    private linksPage = 0;
    private visits: VisitOrder = [];

    create(container: GameObjects.Container): void {
        this.root = this.mobile ? this.scene.add.container(960, 540) : this.scene.add.container(CORK.x, CORK.y).setScale(CORK.scale);
        this.stage = this.scene.add.container(960, 540);
        container.add([this.root, this.stage]);
        this.handPage = 0;
        this.pull = undefined;
        this.threading = false;
        this.linksPage = 0;
        this.busy = false;
        this.selected = null;
        this.drag = undefined;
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

    private cardText(id: BoardNode, x: number, y: number) {
        const { frame, shift } = paperOf(id);
        const ticket = frame === 2;
        // На билете оставляем свободными обе виньетки, на листке — перфорацию и рваный край.
        const width = ticket ? 144 : frame === 3 ? 128 : 154;
        const center = x + shift * CARD_W;
        const heading = label(id).replace(/(^| )(в|с|у|на|к|№) /gi, '$1$2\u00a0');
        const title = this.text(center, y, heading, ticket ? 19 : 22, width, INK)
            .setFontStyle('bold').setLineSpacing(-4);
        const source = this.text(center, y, t(`express.board.source.${id}`), ticket ? 15 : 16, width, '#60402c')
            .setLineSpacing(-2).setName(`verdict-source-${id}`);
        const gap = ticket ? 2 : 5;
        const height = ticket ? 74 : 102;
        for (const line of [title, source]) {
            let size = parseInt(String(line.style.fontSize));
            const room = line === title ? (ticket ? 39 : 52) : height - title.height - gap;
            while (size > 10 && (line.height > room || line.width > width)) line.setFontSize(--size);
            line.setFixedSize(CARD_W, line.height);
        }
        const middle = y + (frame === 0 ? 2 : frame === 3 ? -3 : 0);
        title.setY(middle - (source.height + gap) / 2);
        source.setY(middle + (title.height + gap) / 2);
        return { text: title, source };
    }

    /** Кнопка в одном из четырёх мест над кармашками. */
    private action(slot: 0 | 1 | 2 | 3, caption: string, name: string, press: () => void, lit = false, layer = this.panel) {
        const button = puzzleButton(layer, BUTTONS.x[slot], BUTTONS.y, BUTTONS.width, BUTTONS.height, caption, 32, name,
            () => { if (!this.busy && !this.drag?.hand && !this.pull) press(); }, this.mobile ? 'pointerdown' : 'pointerup');
        button.setState(true, lit);
        return button;
    }

    private drawStrip(): void {
        this.panel.add(this.scene.add.rectangle(0, STRIP.y, STRIP.width, STRIP.height, 0x241413, .88).setStrokeStyle(2, 0xbd9252));
        this.message = this.text(0, STRIP.y, '', 32, STRIP.width - 40);
        this.panel.add(this.message);
    }

    private show(page: Page, placing?: BoardNode): void {
        this.hand = undefined;
        this.onBoard = !this.mobile && page === 'board';
        this.placing = placing;
        this.ghost = undefined;
        this.content?.destroy();
        this.panel?.destroy();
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
        this.panel = this.scene.add.container(0, 0);
        this.stage.add(this.panel);
        this.drawStrip();
        if (page === 'visits') {
            this.drawVisitsPage();
            return;
        }
        if (page === 'connections') this.drawConnections();
        else if (this.mobile) this.drawMobileBoard();
        else this.drawBoard();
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
            const { frame, shift, tall } = paperOf(id);
            const paper = this.scene.add.image(x, y, PAPERS, frame).setDisplaySize(width, height * tall)
                .setName(`verdict-node-${id}`).setInteractive({ cursor: 'var(--cursor-action)' });
            paper.on('pointerdown', (pointer: Input.Pointer) => {
                if (this.busy || this.pull) return;
                const point = this.local(pointer);
                this.pull = { pointer: pointer.id, from: id, start: point, point, moved: false };
            });
            const caption = this.text(x + shift * width, y + 2, label(id), 36, width * .8, INK).setFontStyle('bold');
            for (let size = 35; size >= 24 && (caption.height > height - 26 || caption.width > width * .82); size--) caption.setFontSize(size);
            const pin = this.scene.add.circle(x, y - height / 2 + 2, 11, 0xab7844).setStrokeStyle(3, 0x422719);
            this.touchCards.set(id, { paper, pin });
            papers.push(paper);
            captions.push(caption);
            pins.push(pin);
        });
        this.strings = this.scene.add.graphics();
        this.marks = this.scene.add.graphics();
        this.content.add([this.marks, ...papers, this.strings, ...captions, ...pins]);
        if (!this.touchOrder.length) this.content.add(this.text(0, -60, t('express.board.touch.empty'), 40, 1100, INK));
        this.mobileSelection();
    }

    /** Text of the lower strip, shrunk only when a long testimony needs it. */
    private setMessage(value: string): void {
        const { message } = this;
        if (!message) return;
        message.setText(value);
        message.setFontSize(32);
        for (let size = 31; size >= 22 && message.height > STRIP.height - 8; size--) message.setFontSize(size);
    }

    /** Lower strip and buttons for the selected card. */
    private mobileSelection(): void {
        const { state } = this.services;
        const id = this.selected;
        const topic = TOPICS.find(item => item.record === id);
        const clue = CASE_CLUES.find(c => c === id);
        this.setMessage(!id ? `${this.question()}\n${t('express.board.touch.start')}` : this.threading ? t('express.board.touch.pick').replace('{card}', label(id))
            : `${t(`express.board.source.${id}`)}\n${topic ? t(`express.answer.${id}`) : t(`clue.${id}.text`)}`);
        this.touchActions?.destroy();
        const actions = this.touchActions = this.scene.add.container(0, 0);
        this.panel.add(actions);
        const button = (slot: 0 | 1 | 2 | 3, caption: string, name: string, press: () => void, lit = false) => this.action(slot, caption, name, press, lit, actions);
        const count = CONNECTIONS.filter(edge => state.hasFlag(edge.flag)).length;
        button(0, `${t('express.board.link.count')} ${count}`, 'verdict-connections', () => this.show('connections'));
        if (id) {
            button(1, t(this.threading ? 'express.board.cancel' : 'express.board.touch.thread'), 'verdict-thread', () => {
                this.threading = !this.threading;
                this.mobileSelection();
            }, this.threading);
        }
        const suspect = this.accusable(id);
        if (suspect) button(2, t('express.board.link.accuse'), 'verdict-accuse', () => void this.accuse(suspect), true);
        else if (clue) button(2, t('express.board.link.review'), 'verdict-review', () => void this.review(clue));
        if (visitsOpen(state)) button(3, t('express.board.visits'), 'verdict-visits', () => this.show('visits'), true);
        if (isCaseProven(state) && !state.hasFlag('EXPRESS_VERDICT')) {
            button(3, t('express.board.link.explain'), 'verdict-go', () => this.finishCase(), true);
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
        const marks = this.marks!.clear();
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
            paper.setTint(isStatement(id) ? STATEMENT_TINT : 0xffffff);
            this.halo(marks, lit, linked.has(id), paper.x, paper.y, paper.displayWidth, paper.displayHeight);
            dot.setFillStyle(lit || linked.has(id) ? 0xf9bd57 : 0xab7844);
        }
    }

    /** Кайма под бумажкой: выбранная — красная с золотом, связанная — золотая. */
    private halo(g: GameObjects.Graphics, lit: boolean, linked: boolean, x: number, y: number, w: number, h: number): void {
        if (w <= 0 || !lit && !linked) return;
        const grow = lit ? 10 : 7;
        g.fillStyle(lit ? 0xb0302f : 0xffc24d).fillRoundedRect(x - w / 2 - grow, y - h / 2 - grow, w + 2 * grow, h + 2 * grow, 14);
        if (lit) g.fillStyle(0xffe08a).fillRoundedRect(x - w / 2 - 5, y - h / 2 - 5, w + 10, h + 10, 10);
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

    private drawBoard(): void {
        const { state } = this.services;
        const layout = state.expressBoard;
        const pending = this.shownRecords().filter(id => !layout.some(card => card.id === id)).length;
        for (const dir of [-1, 1]) {
            puzzleButton(this.panel, dir * 717, -36, 88, 88, dir < 0 ? '←' : '→', 40, dir < 0 ? 'verdict-left' : 'verdict-right',
                () => { if (!this.busy && !this.drag?.hand) this.pan((Math.round(state.expressScroll / STEP) + dir) * STEP); }, 'pointerup');
        }
        const field = this.scene.add.rectangle(0, -20, HALF_VIEW * 2, 480, 0x321908, 0.06)
            .setInteractive({ cursor: 'var(--cursor-grab)' }).setName('verdict-field');
        field.on('pointerdown', (pointer: Input.Pointer) => {
            if (this.busy) return;
            const start = this.local(pointer);
            const from = this.placing ? undefined : this.at(start);
            const pin = !!from && Math.abs(start.y - this.cards.get(from)!.pin.y) < 16;
            this.drag = { from, start, point: start, moved: false, scroll: state.expressScroll, pin };
        });
        this.strings = this.scene.add.graphics();
        this.overview = this.scene.add.graphics();
        this.marks = this.scene.add.graphics();
        this.content.add([field, this.strings, this.overview, this.marks]);
        if (!layout.length && !this.placing) this.content.add(this.text(0, -40, t('express.board.empty'), 32, 800, INK));
        layout.forEach(({ id, x, y }) => {
            const paper = this.paper(id).setPosition(x, y).setName(`verdict-node-${id}`);
            const { text: card, source } = this.cardText(id, x, y);
            const pin = this.scene.add.circle(x, y - 62, 8, 0xab7844).setStrokeStyle(2, 0x422719);
            this.cards.set(id, { paper, text: card, source, pin });
            this.content.add([paper, card, source, pin]);
        });
        const ghostPaper = this.scene.add.image(0, 0, PAPERS, 0).setDisplaySize(CARD_W, CARD_H);
        const ghostText = this.text(0, 0, '', 24, CARD_W - 34, INK).setFontStyle('bold');
        this.ghost = { box: this.scene.add.container(0, 0, [ghostPaper, ghostText]).setVisible(false), paper: ghostPaper, text: ghostText };
        this.content.add(this.ghost.box);
        this.action(0, t('express.board.notebook') + (pending ? `  +${pending}` : ''), 'verdict-notebook', () => this.openHand(0));
        const count = CONNECTIONS.filter(edge => state.hasFlag(edge.flag)).length;
        this.summary = this.scene.add.container(0, 0);
        this.panel.add(this.summary);
        if (count) this.action(1, t('express.board.link.count') + ' ' + count, 'verdict-connections', () => this.show('connections'), false, this.summary)
            .caption.setName('verdict-count');
        this.refresh();
        this.selection();
    }

    private paper(id: BoardNode): GameObjects.Image {
        return this.scene.add.image(0, 0, PAPERS, paperOf(id).frame).setDisplaySize(CARD_W, CARD_H * paperOf(id).tall).setTint(isStatement(id) ? STATEMENT_TINT : 0xffffff);
    }

    private selection(): void {
        const { state } = this.services;
        this.actions?.destroy();
        this.actions = this.scene.add.container(0, 0);
        this.panel.add(this.actions);
        const button = (slot: 0 | 1 | 2 | 3, title: string, key: string, press: () => void, lit = false) => this.action(slot, title, key, press, lit, this.actions);
        const id = this.selected;
        this.summary?.setVisible(!id || !state.hasSeenTalk(id));
        if (this.placing) {
            this.setMessage(t('express.board.place') + ' «' + label(this.placing) + '»');
            button(3, t('express.board.cancel'), 'verdict-cancel', () => this.show('board'));
            return;
        }
        if (!id) {
            this.setMessage(`${this.question()}\n${t('express.board.link.start')}`);
            if (visitsOpen(state)) button(3, t('express.board.visits'), 'verdict-visits', () => this.show('visits'), true);
            if (isCaseProven(state) && !state.hasFlag('EXPRESS_VERDICT')) {
                button(3, t('express.board.link.explain'), 'verdict-go', () => this.finishCase(), true);
            }
            return;
        }
        const topic = TOPICS.find(item => item.record === id);
        const detail = topic ? t(`express.answer.${id}`) : id === 'TIME_STOPPED'
            ? t('express.link.time.result') : t(`clue.${id}.text`);
        this.setMessage(detail);
        if (state.hasSeenTalk(id)) {
            button(1, t('express.board.reread'), 'verdict-reread', () => this.setMessage(t(`express.answer.${id}`)));
        }
        button(2, t('express.board.remove'), 'verdict-remove', () => {
            state.expressBoard = state.expressBoard.filter(item => item.id !== id);
            state.expressScroll = clampPan(state.expressBoard, state.expressScroll);
            this.saveLayout();
        });
        const clue = CASE_CLUES.find(c => c === id);
        const suspect = this.accusable(id);
        if (suspect) button(3, t('express.board.link.accuse'), 'verdict-accuse', () => void this.accuse(suspect), true);
        else if (clue) button(3, t('express.board.link.review'), 'verdict-review', () => void this.review(clue));
    }

    /** Пока дело идёт, под рукой только нужные записи; раскрытое дело видно целиком. */
    private shownRecords(): BoardNode[] {
        const { state } = this.services;
        return isCaseProven(state) ? records(state) : activeRecords(state);
    }

    private question(): string {
        const { state } = this.services;
        const stage = stageOf(flag => state.hasFlag(flag));
        if (['blood', 'tea', 'cry', 'snow', 'prank', 'theft'].includes(stage)) return t('goal.EXPRESS_SOLVED');
        return t(stage === 'visits' && !visitsOpen(state) ? 'express.stage.steps' : `express.stage.${stage}`);
    }

    private accusable(id: BoardNode | null): SuspectId | undefined {
        const { state } = this.services;
        const who = id && !state.hasFlag('EXPRESS_VERDICT') ? versionAgainst(state, id) : undefined;
        return who && !state.hasFlag(flagOf('ACCUSED', who)) ? who : undefined;
    }

    private drawVisitsPage(): void {
        drawVisits(this.panel, {
            order: this.visits, message: value => this.setMessage(value),
            change: order => { this.visits = order; this.services.sfx('sfx_click'); },
            submit: () => {
                if (this.busy) return;
                const result = checkVisits(this.visits);
                if (result === 'ok') void this.finishVisits();
                else this.setMessage(t(`express.visits.wrong.${result}`));
            },
        });
        this.action(3, t('express.board.link.back'), 'verdict-back', () => this.show('board'));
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

    /** Выводы: четыре листка на страницу. */
    private drawConnections(): void {
        const entries = CONNECTIONS.filter(edge => this.services.state.hasFlag(edge.flag));
        const pages = Math.max(1, Math.ceil(entries.length / 4));
        const page = this.linksPage = Math.max(0, Math.min(this.linksPage, pages - 1));
        entries.slice(page * 4, page * 4 + 4).forEach(({ conclusion, pair }, i) => {
            const x = i % 2 ? 380 : -380, y = i < 2 ? -204 : 76;
            const result = this.text(x, y + 32, t(`express.link.${conclusion}.result`), 31, 680, INK);
            for (let size = 30; size >= 24 && result.height > 170; size--) result.setFontSize(size);
            const title = this.text(x, y - 84, `${label(pair[0])} · ${label(pair[1])}`, 28, 1200, '#96342c').setFontStyle('bold');
            for (let size = 27; size >= 22 && title.width > 700; size--) title.setFontSize(size);
            this.panel.add([
                this.scene.add.rectangle(x + 6, y + 9, 730, 256, 0x2a160d, .35),
                this.scene.add.rectangle(x, y, 730, 256, 0xfff3d6).setStrokeStyle(3, 0x8a5a32),
                title, result,
                this.scene.add.circle(x, y - 124, 10, 0xf9bd57).setStrokeStyle(3, 0x422719),
            ]);
        });
        this.setMessage(t('express.board.connections') + (pages > 1 ? `   ·   ${page + 1} / ${pages}` : ''));
        const turn = (by: number) => { this.linksPage = page + by; this.show('connections'); };
        this.action(0, '←', 'verdict-links-prev', () => turn(-1)).setState(page > 0);
        this.action(1, '→', 'verdict-links-next', () => turn(1)).setState(page + 1 < pages);
        this.action(3, t('express.board.link.back'), 'verdict-back', () => this.show('board'));
    }

    private openHand(page = this.handPage): void {
        const { state } = this.services;
        const pending = this.shownRecords().filter(id => !state.expressBoard.some(card => card.id === id));
        const pages = Math.max(1, Math.ceil(pending.length / HAND_SIZE));
        this.handPage = Math.max(0, Math.min(page, pages - 1));
        this.hand?.destroy();
        this.onBoard = false;
        this.ghost?.box.setVisible(false);
        const hand = this.scene.add.container(0, 0);
        this.hand = hand;
        this.panel.add(hand);
        const shade = this.scene.add.rectangle(0, 54, 1620, 860, 0x241413, 0.9).setInteractive();
        shade.on('pointerdown', () => this.show('board'));
        hand.add(shade);
        hand.add(this.text(0, -335, t('express.board.notebook') + '  ·  ' + pending.length, 42, 980));
        hand.add(this.text(0, -284, t(pending.length ? 'express.board.take' : 'express.board.allPinned'), 30, 1400));
        const start = this.handPage * HAND_SIZE;
        const shown = pending.slice(start, start + HAND_SIZE);
        shown.forEach((id, i) => {
            const { x, y, angle } = handPosition(i, shown.length);
            const paper = this.scene.add.container(x, y);   // наклонён только лист: повёрнутый текст WebGL рисует с дырами
            hand.add(paper);
            const face = sprite(this.scene, PAPERS, PAPER_OF[id] ?? 0, 430, 288).setRotation(angle).setTint(isStatement(id) ? STATEMENT_TINT : 0xffffff)
                .setName(`verdict-add-${id}`).setInteractive({ cursor: 'var(--cursor-grab)' });
            face.scaleY *= paperOf(id).tall;
            const shift = paperOf(id).shift * 430;
            const kind = id === 'TIME_STOPPED' ? 'deduction' : isStatement(id) ? 'statement' : 'entry';
            paper.add([
                face, this.text(shift, -80, PAPER_OF[id] === 2 ? '' : t(`express.board.${kind}`), 20, 300, '#885433'),
                this.text(shift, PAPER_OF[id] === 2 ? -24 : -20, label(id), 34, 330, INK).setFontStyle('bold'), this.text(shift, PAPER_OF[id] === 2 ? 34 : 62, t(`express.board.source.${id}`), 26, 330, '#71472d'),
            ]);
            face.on('pointerover', () => {
                paper.setY(y - 10).setScale(1.04);
            });
            face.on('pointerout', () => {
                paper.setY(y).setScale(1);
            });
            face.on('pointerdown', (pointer: Input.Pointer) => {
                const point = this.local(pointer);
                this.show('board', id);
                this.drag = { hand: true, start: point, point, scroll: state.expressScroll, moved: false, pin: false };
            });
        });
        if (pages > 1) {
            for (const dir of [-1, 1]) {
                this.action(dir < 0 ? 0 : 1, dir < 0 ? '←' : '→', dir < 0 ? 'hand-prev' : 'hand-next', () => this.openHand(this.handPage + dir), false, hand)
                    .setState(this.handPage + dir >= 0 && this.handPage + dir < pages);
            }
            hand.add(this.text(-374, 340, `${this.handPage + 1} / ${pages}`, 30, 150));
        }
        this.action(3, t('express.board.link.back'), 'verdict-back', () => this.show('board'), false, hand);
    }

    private local(pointer: Input.Pointer): Point {
        return localPointer(this.root, pointer);
    }

    private pinPoint(id: BoardNode): Point {
        const { x, y } = this.cards.get(id)!.pin;
        return { x, y };
    }

    private at(point: Point, ignore?: BoardNode): BoardNode | undefined {
        for (const [id, { paper }] of this.cards) {
            if (id !== ignore && Math.abs(paper.x - point.x) <= CARD_W / 2 &&
                Math.abs(point.y - paper.y) <= CARD_H / 2) return id;
        }
    }

    private pan(x: number): void {
        const { state } = this.services;
        state.expressScroll = clampPan(state.expressBoard, x);
        this.ghost?.box.setVisible(false);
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
        this.ghost?.box.setVisible(visible);
        if (visible && id && this.ghost) {
            const { state } = this.services;
            const pos = this.placement(id, point);
            this.ghost.box.setPosition(pos.x - state.expressScroll, pos.y);
            this.ghost.paper.setFrame(PAPER_OF[id] ?? 0).setTint(canPlace(state.expressBoard, pos) ? 0xffe59d : 0xf89783);
            this.ghost.text.setText(label(id));
        }
    }

    private release(pointer: Input.Pointer): void {
        if (this.mobile) { this.pullEnd(pointer); return; }
        const drag = this.drag;
        this.drag = undefined;
        if (!drag || this.busy) return;
        this.ghost?.box.setVisible(false);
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
                this.setMessage(t('express.board.occupied'));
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
            const shown = end > start;
            const { width, height } = card.paper.frame;
            card.paper.setX(x).setVisible(shown);
            if (shown) card.paper.setCrop(start / CARD_W * width, 0, (end - start) / CARD_W * width, height);
            const shift = paperOf(item.id).shift * CARD_W;
            for (const line of [card.text, card.source]) {
                line.setX(x + shift).setVisible(shown);
                if (shown) line.setCrop(start, 0, end - start, line.height);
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
        const marks = this.marks!.clear();
        for (const [id, card] of this.cards) {
            const left = Math.max(-HALF_VIEW, card.paper.x - CARD_W / 2), right = Math.min(HALF_VIEW, card.paper.x + CARD_W / 2);
            this.halo(marks, active === id, linked.has(id), (left + right) / 2, card.paper.y, right - left, CARD_H);
            card.text.setAlpha(active && active !== id && !linked.has(id) ? 0.72 : 1);
            card.source.setAlpha(card.text.alpha);
            card.paper.setAlpha(card.text.alpha);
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
            const recordCount = [from, to].filter(node => !node.startsWith('CLUE_')).length;
            this.setMessage(t(added ? 'express.board.draft.' + recordCount : 'express.board.unthread'));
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
            await this.services.say('spitz', `express.review.${clue}`);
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
