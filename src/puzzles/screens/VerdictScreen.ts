import type { GameObjects, Input } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import type { FlagId } from '../../game/data/types';
import { CASE_CLUES, CONNECTIONS, VERDICT_LINKS, findConnection, isCaseProven, nodeAvailable, type BoardNode } from '../logic/expressBoard';
import { flagOf, noteFor, SUSPECTS, suspect, type SuspectId } from '../logic/case';

const t = (key: string) => getGameData()?.texts.t(key) ?? key;
const label = (id: BoardNode) => t(`express.board.card.${id}`);
const PAPER = '#f1dfb8';
const INK = '#39231a';
const CARD_W = 292;
const CARD_H = 52;
const NODES = [
    ['CLUE_SALT', -421, -199], ['CLUE_WATCH_HAT', -421, -123], ['CLUE_PEACOCK_PROGRAM', -421, -47],
    ['CLUE_SANDAL', -421, 29], ['CLUE_WRAPPER', -421, 105],
    ['CLUE_STATION_TIME', -126, -226], ['TIME_STOPPED', 134, -226],
    ['CLUE_STAIN', 422, -216], ['CLUE_HOTDOG', 422, -152], ['CLUE_TEA', 422, -88], ['CLUE_TEA_ORDER', 422, -24],
    ['CLUE_WATCH_CASE', 422, 40], ['CLUE_SLIPPERS', 422, 104], ['CLUE_CRACKER', 422, 168],
] as const satisfies readonly (readonly [BoardNode, number, number])[];
const LEADS: readonly [string, FlagId][] = [
    ['peacock', 'EXPRESS_LINK_PEACOCK'], ['plombir', 'EXPRESS_LINK_PLOMBIR'], ['salt', 'EXPRESS_LINK_SALT'],
];

const REVIEWED_BY: Partial<Record<typeof CASE_CLUES[number], string>> = {
    CLUE_SALT: 'salt', CLUE_TEA_ORDER: 'salt', CLUE_WATCH_HAT: 'fifa', CLUE_WATCH_CASE: 'fifa',
    CLUE_PEACOCK_PROGRAM: 'peacock', CLUE_CRY_STATEMENT: 'peacock', CLUE_WET_TRACKS: 'plombir',
    CLUE_SANDAL: 'plombir', CLUE_SLIPPERS: 'plombir', CLUE_WRAPPER: 'ledenchik', CLUE_CRACKER: 'ledenchik',
    CLUE_STAIN: 'stain', CLUE_NAPKIN: 'stain', CLUE_HOTDOG: 'stain', CLUE_TEA: 'tea', CLUE_STATION_TIME: 'time',
};

type Point = { x: number; y: number };
type Page = 'board' | 'leads' | 'review' | 'accuse' | 'connections' | 'conclude';
type Card = { text: GameObjects.Text; pin: GameObjects.Arc };

/** A connection records a conclusion. Flags keep the board intact after leaving the restaurant. */
export class VerdictScreen extends OverlayScreen {
    readonly closeStyle = { color: PAPER, backgroundColor: '#482a20', stroke: '#482a20', strokeThickness: 0 };
    private root!: GameObjects.Container;
    private content!: GameObjects.Container;
    private strings?: GameObjects.Graphics;
    private counter?: GameObjects.Text;
    private message?: GameObjects.Text;
    private cards = new Map<BoardNode, Card>();
    private selected: BoardNode | null = null;
    private drag?: { from: BoardNode; start: Point; point: Point; moved: boolean };
    private busy = false;

    create(container: GameObjects.Container): void {
        this.root = container;
        this.busy = false;
        this.selected = null;
        this.drag = undefined;
        container.add(this.scene.add.rectangle(0, 0, 1188, 788, 0x3c211a, 0.76));
        container.add(this.scene.add.rectangle(0, 12, 1146, 730, 0x462e23, 0.42).setStrokeStyle(2, 0xbd9252));
        this.root.add(this.text(0, -345, t('express.board.title'), 39, 880));
        this.show('board');
        this.scene.input.on('pointermove', this.move, this);
        this.scene.input.on('pointerup', this.release, this);
        this.scene.input.on('pointerupoutside', this.release, this);
        this.scene.events.once('shutdown', () => {
            this.scene.input.off('pointermove', this.move, this);
            this.scene.input.off('pointerup', this.release, this);
            this.scene.input.off('pointerupoutside', this.release, this);
        });
    }

    private text(x: number, y: number, value: string, size: number, width: number, color = PAPER): GameObjects.Text {
        return this.scene.add.text(x, y, value, {
            fontFamily: 'Georgia, serif', fontSize: `${size}px`, color, align: 'center', wordWrap: { width },
        }).setOrigin(0.5);
    }

    private button(x: number, y: number, value: string, width: number, name: string, action: () => void, enabled = true): GameObjects.Text {
        const button = this.text(x, y, value, 23, width - 18, INK).setFixedSize(width, 46)
            .setPadding(6, 9, 6, 0).setBackgroundColor(PAPER).setName(name);
        if (enabled) button.setInteractive({ cursor: 'var(--cursor-action)' }).on('pointerup', () => { if (!this.busy) action(); });
        else button.setAlpha(0.5);
        this.content.add(button);
        return button;
    }

    private show(page: Page): void {
        this.content?.destroy();
        this.selected = null;
        this.drag = undefined;
        this.cards.clear();
        this.strings = undefined;
        this.content = this.scene.add.container(0, 0);
        this.root.add(this.content);
        if (page === 'board') this.drawBoard();
        else this.drawPage(page);
    }

    private drawBoard(): void {
        const { state } = this.services;
        this.content.add(this.text(0, -292, t('express.board.link.instructions'), 23, 1000));
        this.content.add(this.text(-421, -258, t('express.board.link.cabins'), 19, 282));
        this.content.add(this.text(422, -270, t('express.board.link.evidence'), 19, 282));
        this.content.add(this.text(0, -264, '23:58   ·   23:59   ·   00:00', 19, 300));
        this.strings = this.scene.add.graphics();
        this.content.add(this.strings);
        for (const [id, x, y] of NODES) {
            const available = nodeAvailable(state, id);
            const width = Math.abs(x) < 200 ? 222 : CARD_W;
            const title = available ? label(id) : t(`express.board.missing.${id}`);
            const card = this.text(x, y, title, 22, width - 28, INK).setFixedSize(width, CARD_H)
                .setPadding(8, 12, 8, 0).setName(`verdict-node-${id}`);
            const point = this.pinPoint(id);
            const pin = this.scene.add.circle(point.x, point.y, 6, 0xab7844).setStrokeStyle(2, 0x422719);
            this.cards.set(id, { text: card, pin });
            this.content.add([card, pin]);
            if (id === 'CLUE_PEACOCK_PROGRAM' && !state.hasFlag('EXPRESS_LINK_PEACOCK') && !state.hasFlag('EXPRESS_VERDICT')) {
                const circles = this.scene.add.graphics().lineStyle(2, 0xb64534)
                    .strokeCircle(point.x - 1, point.y, 11).strokeCircle(point.x + 1, point.y - 1, 15);
                this.content.add(circles);
            }
            if (available) {
                card.setInteractive({ cursor: 'var(--cursor-grab)' });
                card.on('pointerdown', (pointer: Input.Pointer) => {
                    if (this.busy) return;
                    const point = this.local(pointer);
                    this.drag = { from: id, start: point, point, moved: false };
                });
            } else card.setAlpha(0.6);
        }
        this.message = this.text(0, 250, t('express.board.link.start'), 23, 1010);
        this.content.add(this.message);
        this.counter = this.button(-421, 200, '', 265, 'verdict-connections', () => this.show('connections'));
        this.button(-411, 321, t('express.board.link.leads'), 264, 'verdict-leads', () => this.show('leads'));
        this.button(-136, 321, t('express.board.link.review'), 244, 'verdict-review', () => this.show('review'));
        const closed = state.hasFlag('EXPRESS_VERDICT');
        this.button(116, 321, t('express.board.link.accuse'), 228, 'verdict-accuse', () => this.show('accuse'), !closed);
        this.button(400, 321, t(closed ? 'express.board.link.closed' : 'express.board.link.explain'), 310,
            'verdict-go', () => this.show('conclude'), !closed && isCaseProven(state));
        this.refresh();
    }

    private drawPage(page: Exclude<Page, 'board'>): void {
        const { state } = this.services;
        this.content.add(this.text(0, -264, t(`express.board.link.${page}`), 32, 960));
        if (page === 'leads') {
            LEADS.forEach(([key, flag], i) => {
                const excluded = state.hasFlag(flag);
                const title = t(`express.lead.${key}.title`);
                const y = -167 + i * 139;
                const heading = this.text(0, y, title, 28, 890);
                this.content.add(heading);
                if (excluded) {
                    this.content.add(this.scene.add.graphics().lineStyle(2, 0xf09584).lineBetween(-heading.width / 2, y, heading.width / 2, y));
                }
                this.content.add(this.text(0, y + 51, t(`express.lead.${key}.${excluded ? 'checked' : 'hint'}`), 23, 850));
            });
        } else if (page === 'connections') {
            const linked = CONNECTIONS.filter(({ flag }) => state.hasFlag(flag));
            if (!linked.length) this.content.add(this.text(0, 0, t('express.board.link.no_connections'), 27, 820));
            linked.forEach(({ conclusion, pair }, i) => {
                const y = -192 + i * 65;
                this.content.add(this.text(0, y, `${label(pair[0])}  ·  ${label(pair[1])}`, 21, 1000, '#f5cb91'));
                this.content.add(this.text(0, y + 24, t(`express.link.${conclusion}.result`), 19, 1060));
            });
        } else if (page === 'review') {
            const found = CASE_CLUES.filter(clue => state.hasClue(clue));
            if (!found.length) this.content.add(this.text(0, 0, t('express.board.link.no_clues'), 27, 820));
            found.forEach((clue, i) => {
                this.button(-375 + (i % 3) * 375, -185 + Math.floor(i / 3) * 64, t(`clue.${clue}.title`), 344,
                    `verdict-review-${clue}`, () => void this.review(clue));
            });
        } else if (page === 'conclude') {
            this.message = this.text(0, 170, t('express.board.link.conclude_prompt'), 23, 1000);
            this.content.add(this.message);
            this.button(-260, -65, t('express.board.link.conclude_attack'), 465, 'verdict-conclude-attack',
                () => this.message?.setText(t('express.board.link.conclude_retry')));
            this.button(240, -65, t('express.board.link.conclude_freeze'), 465, 'verdict-conclude-freeze',
                () => this.finishCase());
        } else {
            this.content.add(this.text(0, -180, t('express.board.link.accuse_prompt'), 25, 830));
            SUSPECTS.forEach(({ id, against }, i) => {
                const tried = state.hasFlag(flagOf('ACCUSED', id));
                const hasEvidence = state.hasClue(against);
                const name = getGameData()?.characters.names[id] ?? id;
                const x = -351 + (i % 3) * 351;
                const y = -72 + Math.floor(i / 3) * 112;
                this.button(x, y, `${tried ? '✓ ' : ''}${name}`,
                    324, `verdict-accuse-${id}`, () => void this.accuse(id), hasEvidence && !tried);
                this.content.add(this.text(x, y + 34, hasEvidence ? t(`clue.${against}.title`) : t('express.board.link.accuse_no_evidence'), 17, 324));
            });
        }
        this.button(0, 321, t('express.board.link.back'), 250, 'verdict-back', () => this.show('board'));
    }

    private local(pointer: Input.Pointer): Point {
        return { x: pointer.worldX - this.root.x, y: pointer.worldY - this.root.y };
    }

    private pinPoint(id: BoardNode): Point {
        const [, x, y] = NODES.find(([node]) => node === id)!;
        return { x: Math.abs(x) < 200 ? x : x - Math.sign(x) * (CARD_W / 2 - 11), y: Math.abs(x) < 200 ? y + 21 : y };
    }

    private move(pointer: Input.Pointer): void {
        if (!this.drag || this.busy) return;
        const point = this.local(pointer);
        const { start } = this.drag;
        this.drag.point = point;
        if (Math.hypot(point.x - start.x, point.y - start.y) > 14) this.drag.moved = true;
        this.refresh();
    }

    private release(pointer: Input.Pointer): void {
        const drag = this.drag;
        this.drag = undefined;
        if (!drag || this.busy) return;
        const point = this.local(pointer);
        const target = NODES.find(([, x, y]) => Math.abs(point.x - x) <= (Math.abs(x) < 200 ? 111 : CARD_W / 2)
            && Math.abs(point.y - y) <= CARD_H / 2)?.[0];
        if (drag.moved) this.selected = drag.from;
        if (target && nodeAvailable(this.services.state, target)) {
            if (!this.selected || target === this.selected) this.selected = target === this.selected && !drag.moved ? null : target;
            else { void this.connect(this.selected, target); return; }
        }
        this.message?.setText(t(this.selected ? 'express.board.link.other' : 'express.board.link.start'));
        this.refresh();
    }

    private refresh(): void {
        const { state } = this.services;
        this.strings?.clear();
        for (const { flag, conclusion, pair: [from, to] } of CONNECTIONS) {
            if (!state.hasFlag(flag)) continue;
            this.drawString(this.pinPoint(from), this.pinPoint(to), LEADS.some(([key]) => key === conclusion) ? 0xf09584 : 0xf0bb71, 0.9);
        }
        const active = this.drag?.moved ? this.drag.from : this.selected;
        if (this.drag?.moved) this.drawString(this.pinPoint(this.drag.from), this.drag.point, 0xf4dfa3, 0.85);
        const verified = VERDICT_LINKS.filter(flag => state.hasFlag(flag)).length;
        this.counter?.setText(`${t('express.board.link.count')} ${verified} / ${VERDICT_LINKS.length}`);
        for (const [id, card] of this.cards) {
            card.text.setBackgroundColor(active === id ? '#ffe59d' : PAPER);
            card.pin.setFillStyle(active === id ? 0xf9bd57 : 0xab7844);
        }
    }

    private drawString(a: Point, b: Point, color: number, alpha: number): void {
        this.strings?.lineStyle(7, 0x39251d, 0.55).lineBetween(a.x, a.y + 2, b.x, b.y + 2);
        this.strings?.lineStyle(4, color, alpha).lineBetween(a.x, a.y, b.x, b.y);
    }

    private async connect(from: BoardNode, to: BoardNode): Promise<void> {
        const { state, progress, checkpoint, say } = this.services;
        const result = findConnection(state, from, to);
        if (!result) {
            this.message?.setText(t(from === 'CLUE_SALT' && to === 'CLUE_STAIN' || to === 'CLUE_SALT' && from === 'CLUE_STAIN'
                ? 'express.board.link.wrong_salt' : 'express.board.link.wrong'));
            this.refresh();
            return;
        }
        this.selected = null;
        if (state.hasFlag(result.flag)) {
            this.message?.setText(t(`express.link.${result.conclusion}.result`));
            this.refresh();
            return;
        }
        this.busy = true;
        try {
            state.setFlag(result.flag);
            if (result.flag === 'EXPRESS_LINK_FIFA') state.addClue('CLUE_WATCH_STOPPED');
            if (result.flag === 'EXPRESS_LINK_STAIN') state.addClue('CLUE_KETCHUP');
            progress(); checkpoint();
            this.show('board');
            const key = `express.link.${result.conclusion}`;
            this.message?.setText(t(`${key}.result`));
            this.services.sfx('sfx_chime');
            await say('ksyusha', `${key}.result`);
            if (result.witness) await say(result.witness, `${key}.witness`);
            await say('lekha', `${key}.lekha`);
        } finally { this.busy = false; }
    }

    private async review(clue: typeof CASE_CLUES[number]): Promise<void> {
        this.busy = true;
        try {
            const connection = CONNECTIONS.find(edge => edge.conclusion === REVIEWED_BY[clue]);
            const key = connection && this.services.state.hasFlag(connection.flag)
                ? `express.link.${connection.conclusion}.lekha` : `express.review.${clue}`;
            await this.services.say('lekha', key);
        } finally { this.busy = false; }
    }

    private async accuse(id: SuspectId): Promise<void> {
        const { state, progress, say, note, checkpoint } = this.services;
        const flag = flagOf('ACCUSED', id);
        if (state.hasFlag('EXPRESS_VERDICT') || state.hasFlag(flag) || !state.hasClue(suspect(id).against)) return;
        this.busy = true;
        try {
            state.setFlag(flag); progress(); checkpoint();
            await say(suspect(id).speaker, `express.verdict.offended.${id}`);
            await note(noteFor(id));
            if (this.root.active) this.show('accuse');
        } finally { this.busy = false; }
    }

    private finishCase(): void {
        const { state, progress, checkpoint } = this.services;
        if (!isCaseProven(state)) return;
        state.setFlag('EXPRESS_VERDICT'); progress(); checkpoint();
        this.solve();
    }
}
