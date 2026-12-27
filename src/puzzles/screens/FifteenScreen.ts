import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import {
    CELLS, SIZE, inPlace, isSolved, scramble, slide, solve, solvedRows, type Board,
} from '../logic/fifteen';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { loadArcadeProgress, saveArcadeProgress } from '../../state/SaveService';
import { boxText, zone } from './fullScene';

const t = (id: string) => getGameData()?.texts.t(id) ?? id;

const TILE = 112;
const GAP = 8;
const STEP = TILE + GAP;
const BOARD = SIZE * STEP - GAP;
const TITLE = zone(3.5, 25, 25, 40);
const RULE = zone(3.5, 24.5, 41, 74);
/** Правая колонка между прутьями. */
const SIDE = { x: 85.5 * 19.2, w: 370 };
const SLIDE_MS = 110;

const PLATE = 'pz_lock_plate', TILE_ART = 'lock15_tile';
/** Углубление под плашки на картинке замка (доли ширины и высоты) и её высота в сцене. */
const WELL = { left: .15, right: .851, top: .277, bottom: .866 };
const LOCK = { x: 960, y: 508, height: 968 };

/** Мини-игра после прохождения: расклад заметно глубже, чем у замка в сюжете. */
export const ARCADE_SCRAMBLE_MOVES = 160;

/** После третьей подсказки и стольких ходов Ксюша предлагает вести до конца. */
export const GUIDE_AFTER_MOVES = 150;

/** Реплики шпица: как он решает лапками (`docs/GAMEPLAY.md` §12б). */
export type SpitzBeat = 'start' | 'plan' | 'first' | 'row1' | 'corner' | 'row2' | 'bottom' | 'oops' | 'long' | 'win';
export const FIFTEEN_TEXT_KEYS = [
    ...(['start', 'plan', 'first', 'row1', 'corner', 'row2', 'bottom', 'oops', 'long', 'win'] as const)
        .map(b => `chapel.cage.p15.${b}`),
    'chapel.lock.title', 'chapel.lock.rule', 'chapel.lock.moves', 'chapel.lock.reset', 'chapel.lock.hint',
    'chapel.lock.hint.1', 'chapel.lock.hint.2', 'chapel.lock.hint.3', 'chapel.lock.guide',
] as const;

/** Какую реплику сказать после хода. Чистая функция, чтобы её можно было проверить без Phaser. */
export function beatAfterMove(input: {
    board: Board; moves: number; said: ReadonlySet<SpitzBeat>; bestRows: number; twoPlacedAt: number | null; row2At: number | null;
}): SpitzBeat | null {
    const { board, moves, said, bestRows, twoPlacedAt, row2At } = input;
    const rows = solvedRows(board);
    const once = (b: SpitzBeat) => (said.has(b) ? null : b);
    if (isSolved(board)) return 'win';
    if (rows >= 2 && bestRows < 2) return once('row2');
    if (rows >= 1 && bestRows < 1) return once('row1');
    if (rows < bestRows) return once('oops');
    if (moves === 1) return once('first');
    if (rows === 0 && twoPlacedAt !== null && moves - twoPlacedAt >= 14) return once('corner');
    if (rows >= 2 && row2At !== null && moves - row2At >= 8) return once('bottom');
    if (moves >= 60) return once('long');
    return null;
}

interface Tile { box: GameObjects.Container; face: GameObjects.Graphics; value: number }

export class FifteenScreen extends OverlayScreen {
    private start: Board;
    private board: Board;
    private moves = 0;
    private solved = false;
    private said = new Set<SpitzBeat>();
    private bestRows = 0;
    private twoPlacedAt: number | null = null;
    private row2At: number | null = null;
    private hintStep = 0;
    private guide = false;
    private path: number[] | null = null;

    private tiles = new Map<number, Tile>();
    private glow!: GameObjects.Graphics;
    private counter!: GameObjects.Text;
    private busy = false;
    private root!: GameObjects.Container;
    private playfield!: GameObjects.Container;
    /** Мини-игра после прохождения: без реплик шпица, подсказки Ксюши — текстом сбоку, рекорд по ходам. */
    private readonly arcade: boolean;
    private readonly rng: () => number;
    private note: ReturnType<typeof boxText> | null = null;

    constructor(rng: () => number = Math.random, arcade = false) {
        super();
        this.rng = rng;
        this.arcade = arcade;
        this.start = scramble(rng, arcade ? ARCADE_SCRAMBLE_MOVES : undefined);
        this.board = this.start;
    }

    readonly fullscreen = true;
    readonly bg = 'pz_lock_bg';
    readonly art = [PLATE, TILE_ART];
    isSolved(): boolean { return !this.arcade && this.solved; }

    create(container: GameObjects.Container): void {
        const { scene } = this;
        this.root = container;
        this.busy = false;
        this.tiles.clear();

        boxText(container, TITLE, 46, { color: UI_GOLD, fontStyle: 'bold' }).set(t(this.arcade ? 'chapel.lock.arcade.title' : 'chapel.lock.title'));
        boxText(container, RULE, 33, {}).set(t('chapel.lock.rule'));

        const plate = scene.add.image(LOCK.x, LOCK.y, PLATE);
        plate.setScale(LOCK.height / plate.height);
        const { displayWidth: w, displayHeight: h } = plate;
        const left = LOCK.x + (WELL.left - .5) * w, top = LOCK.y + (WELL.top - .5) * h;
        const wellW = (WELL.right - WELL.left) * w, wellH = (WELL.bottom - WELL.top) * h;
        container.add(plate);
        this.playfield = scene.add.container(left + wellW / 2, top + wellH / 2).setScale(Math.min(wellW, wellH) / (BOARD + 14));
        container.add(this.playfield);
        const slot = this.cellPos(CELLS - 1);
        const bolt = scene.add.graphics({ x: slot.x, y: slot.y });
        bolt.fillStyle(0x150b08).fillRoundedRect(-TILE / 2 + 6, -TILE / 2 + 6, TILE - 12, TILE - 12, 12);
        bolt.fillStyle(0xd9a650).fillCircle(0, -12, 13).fillTriangle(-9, -4, 9, -4, 0, 28);
        this.playfield.add(bolt);

        this.glow = scene.add.graphics();
        this.playfield.add(this.glow);

        for (let i = 0; i < CELLS; i++) {
            const value = this.board[i];
            if (value === 0) continue;
            this.tiles.set(value, this.makeTile(value, i));
        }

        this.counter = puzzleLabel(scene, SIDE.x, 300, '', 40);
        container.add(this.counter);
        puzzleButton(container, SIDE.x, 470, SIDE.w, 124, t('chapel.lock.hint'), 33, 'lock-hint', () => void this.hint());
        puzzleButton(container, SIDE.x, 610, SIDE.w, 124, t('chapel.lock.reset'), 33, 'lock-reset', () => this.reset());
        if (this.arcade) {
            const best = loadArcadeProgress().fifteenBest;
            container.add(puzzleLabel(scene, SIDE.x, 354, best ? t('chapel.lock.arcade.best').replace('{n}', String(best)) : '', 32, { color: UI_GOLD })
                .setName('lock-best'));
            this.note = boxText(container, zone(76, 95, 63.5, 82), 32, {}, 'lock-note');
        }

        this.paint();
        if (this.solved) return;
        if (this.arcade) return;
        if (!this.said.has('start')) void this.speak(['start', 'plan']);
    }

    private cellPos(index: number) {
        const half = BOARD / 2;
        return {
            x: -half + (index % SIZE) * STEP + TILE / 2,
            y: -half + Math.floor(index / SIZE) * STEP + TILE / 2,
        };
    }

    private makeTile(value: number, index: number): Tile {
        const { scene } = this;
        const { x, y } = this.cellPos(index);
        const art = scene.add.image(0, 0, TILE_ART).setDisplaySize(TILE, TILE);
        const face = scene.add.graphics();
        const label = puzzleLabel(scene, 0, -2, String(value), 54, { color: '#3b2112', stroke: '#f6d792', strokeThickness: 3 });
        const hit = scene.add.rectangle(0, 0, TILE, TILE).setName(`lock-tile-${value}`)
            .setInteractive({ cursor: 'var(--cursor-action)' });
        hit.on('pointerdown', () => this.tap(value));
        const box = scene.add.container(x, y, [art, face, label, hit]);
        this.playfield.add(box);
        return { box, face, value };
    }

    private drawTile(tile: Tile): void {
        const placed = inPlace(this.board, tile.value);
        const g = tile.face.clear();
        const h = TILE / 2;
        // «На месте» — тёплый отсвет и золотая кромка поверх плашки.
        if (!placed) return;
        g.fillStyle(0xffe08a, 0.18).fillRoundedRect(-h, -h, TILE, TILE, 16);
        g.lineStyle(4, 0xfff0b8, 0.95).strokeRoundedRect(-h + 3, -h + 3, TILE - 6, TILE - 6, 14);
    }

    private paint(): void {
        for (const tile of this.tiles.values()) this.drawTile(tile);
        this.counter.setText(t('chapel.lock.moves').replace('{n}', String(this.moves)));
        this.glow.clear();
        const next = this.guide || this.hintStep >= 3 ? this.suggestion() : null;
        if (next === null || this.solved) return;
        const { x, y } = this.cellPos(next);
        this.glow.lineStyle(6, 0xfff3a8, 0.95).strokeRoundedRect(x - TILE / 2 - 7, y - TILE / 2 - 7, TILE + 14, TILE + 14, 20);
    }

    /** Индекс клетки, которую двигать следующей. Путь кэшируется, пока игрок идёт по нему. */
    private suggestion(): number | null {
        if (!this.path || this.path.length === 0) this.path = solve(this.board);
        return this.path?.[0] ?? null;
    }

    private tap(value: number): void {
        if (this.busy || this.solved) return;
        const index = this.board.indexOf(value);
        const result = slide(this.board, index);
        if (!result) {
            this.services.sfx('sfx_nope');
            const tile = this.tiles.get(value);
            if (tile) this.scene.tweens.add({ targets: tile.box, angle: 4, duration: 60, yoyo: true, repeat: 1 });
            return;
        }
        if (this.path && result.moved === 1 && this.path[0] === index) this.path.shift();
        else this.path = null;

        this.board = result.board;
        this.moves += result.moved;
        this.services.sfx('sfx_tile_slide');
        for (let i = 0; i < CELLS; i++) {
            const tile = this.tiles.get(this.board[i]);
            if (!tile) continue;
            const { x, y } = this.cellPos(i);
            if (tile.box.x !== x || tile.box.y !== y) this.scene.tweens.add({ targets: tile.box, x, y, duration: SLIDE_MS, ease: 'Sine.easeOut' });
        }
        this.afterMove();
    }

    private afterMove(): void {
        const rows = solvedRows(this.board);
        const beat = beatAfterMove({
            board: this.board, moves: this.moves, said: this.said, bestRows: this.bestRows,
            twoPlacedAt: this.twoPlacedAt, row2At: this.row2At,
        });
        if (this.twoPlacedAt === null && inPlace(this.board, 1) && inPlace(this.board, 2)) this.twoPlacedAt = this.moves;
        if (this.row2At === null && rows >= 2) this.row2At = this.moves;
        this.bestRows = Math.max(this.bestRows, rows);
        if (isSolved(this.board)) this.solved = true;
        this.paint();
        if (this.solved) { void this.finish(); return; }
        if (this.hintStep >= 3 && !this.guide && this.moves >= GUIDE_AFTER_MOVES) {
            this.guide = true;
            void this.speakAs('ksyusha', 'chapel.lock.guide');
            return;
        }
        if (beat) void this.speak([beat]);
    }

    private async finish(): Promise<void> {
        this.busy = true;
        this.services.sfx('sfx_solve');
        if (this.arcade) { this.arcadeWin(); return; }
        this.scene.tweens.add({ targets: this.playfield, scale: this.playfield.scale * 1.03, duration: 120, yoyo: true });
        await this.speak(['win']);
        this.solve();
    }

    private async hint(): Promise<void> {
        if (this.busy || this.solved) return;
        this.hintStep = Math.min(this.hintStep + 1, 3);
        if (this.hintStep >= 3 && this.moves >= GUIDE_AFTER_MOVES) this.guide = true;
        this.paint();
        await this.speakAs('ksyusha', `chapel.lock.hint.${this.hintStep}`);
    }

    private reset(): void {
        if (this.busy || this.solved) return;
        this.board = this.start;
        this.moves = 0;
        this.path = null;
        this.bestRows = 0;
        this.twoPlacedAt = null;
        this.row2At = null;
        for (let i = 0; i < CELLS; i++) {
            const tile = this.tiles.get(this.board[i]);
            if (!tile) continue;
            const { x, y } = this.cellPos(i);
            this.scene.tweens.add({ targets: tile.box, x, y, duration: 220, ease: 'Sine.easeInOut' });
        }
        this.services.sfx('sfx_whoosh');
        this.paint();
    }

    private async speak(beats: SpitzBeat[]): Promise<void> {
        for (const beat of beats) {
            this.said.add(beat);
            await this.speakAs('spitz', `chapel.cage.p15.${beat}`);
        }
    }

    /** Мини-игра: итог, рекорд и кнопка нового расклада вместо закрытия окна. */
    private arcadeWin(): void {
        const previous = loadArcadeProgress().fifteenBest;
        const record = previous === null || this.moves < previous;
        if (record) saveArcadeProgress({ fifteenBest: this.moves });
        this.scene.tweens.add({ targets: this.playfield, scale: this.playfield.scale * 1.03, duration: 120, yoyo: true });
        this.note?.set(t(record ? 'chapel.lock.arcade.record' : 'chapel.lock.arcade.done').replace('{n}', String(this.moves)));
        puzzleButton(this.root, SIDE.x, 956, SIDE.w, 124, t('chapel.lock.arcade.again'), 33, 'lock-again', () => {
            this.start = scramble(this.rng, ARCADE_SCRAMBLE_MOVES);
            this.board = this.start;
            this.moves = 0;
            this.solved = false;
            this.hintStep = 0;
            this.guide = false;
            this.path = null;
            this.root.removeAll(true);
            this.create(this.root);
        });
    }

    private async speakAs(speaker: 'spitz' | 'ksyusha', key: string): Promise<void> {
        if (this.arcade) {
            if (speaker === 'ksyusha') this.note?.set(t(key));
            return;
        }
        const wasBusy = this.busy;
        this.busy = true;
        try { await this.services.say(speaker, key); } finally { this.busy = wasBusy || this.solved; }
    }
}
