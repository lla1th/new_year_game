import type { GameObjects } from 'phaser';
import { isPlaceholder } from '../../game/assets/placeholder';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import {
    CELLS, SIZE, inPlace, isSolved, scramble, slide, solve, solvedRows, type Board,
} from '../logic/fifteen';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { loadArcadeProgress, saveArcadeProgress } from '../../state/SaveService';
import { mobileBoard, MOBILE_BOARD } from './mobileLayout';

const t = (id: string) => getGameData()?.texts.t(id) ?? id;

const TILE = 112;
const GAP = 8;
const STEP = TILE + GAP;
const BOARD = SIZE * STEP - GAP;
const BOARD_X = -120;
const BOARD_Y = 60;
const SIDE_X = 400;
const SLIDE_MS = 110;

// Картинки по заданию docs/fix/LOCK15_CHATGPT.md. Пока их нет — пластина и плашки рисуются кодом.
const ART = { plate: 'lock15_plate', tile: 'lock15_tile' } as const;
/** У `lock15_plate` (1024×1024) углубление под плашки — центральный квадрат 860×860. */
const PLATE_ART_SIZE = 1024;
const PLATE_ART_WELL = 860;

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

interface Tile { box: GameObjects.Container; face: GameObjects.Graphics; art: GameObjects.Image | null; value: number }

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
    private note: GameObjects.Text | null = null;

    constructor(rng: () => number = Math.random, arcade = false) {
        super();
        this.rng = rng;
        this.arcade = arcade;
        this.start = scramble(rng, arcade ? ARCADE_SCRAMBLE_MOVES : undefined);
        this.board = this.start;
    }

    isSolved(): boolean { return !this.arcade && this.solved; }

    private hasArt(key: string): boolean {
        return this.scene.textures.exists(key) && !isPlaceholder(key);
    }

    create(container: GameObjects.Container): void {
        const { scene } = this;
        this.root = container;
        this.busy = false;
        this.tiles.clear();

        const touch = this.mobile;
        const side = touch ? MOBILE_BOARD.sideX : SIDE_X;
        container.add(puzzleLabel(scene, touch ? side : 0, touch ? -366 : -350, t(this.arcade ? 'chapel.lock.arcade.title' : 'chapel.lock.title'), 42, {
            color: UI_GOLD, wordWrap: { width: touch ? MOBILE_BOARD.sideWidth : 960 },
        }));
        // Оставляем место справа для кнопки закрытия панели.
        container.add(puzzleLabel(scene, touch ? side : 0, touch ? -238 : -296, t('chapel.lock.rule'), touch ? 30 : 24, {
            wordWrap: { width: touch ? MOBILE_BOARD.sideWidth : 960 },
        }));

        // Медная пластина замка: картинка, если есть, иначе рамка кодом. Прорезь стопора — всегда кодом поверх.
        const half = BOARD / 2;
        this.playfield = touch ? mobileBoard(container, BOARD_X, BOARD_Y, Math.max(BOARD + 60, (BOARD + 16) * PLATE_ART_SIZE / PLATE_ART_WELL)) : container;
        if (this.hasArt(ART.plate)) {
            const size = (BOARD + 16) * PLATE_ART_SIZE / PLATE_ART_WELL;
            this.playfield.add(scene.add.image(BOARD_X, BOARD_Y, ART.plate).setDisplaySize(size, size));
        } else {
            const frame = scene.add.graphics({ x: BOARD_X, y: BOARD_Y });
            frame.fillStyle(0x2a1710).fillRoundedRect(-half - 30, -half - 30, BOARD + 60, BOARD + 60, 26);
            frame.fillStyle(0x8a5a26).fillRoundedRect(-half - 22, -half - 22, BOARD + 44, BOARD + 44, 22);
            frame.fillStyle(0x3a2216).fillRoundedRect(-half - 8, -half - 8, BOARD + 16, BOARD + 16, 14);
            frame.fillStyle(0xd9a650);
            for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) frame.fillCircle(x * (half + 11), y * (half + 11), 6);
            this.playfield.add(frame);
        }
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

        this.counter = puzzleLabel(scene, side, touch ? -113 : -150, '', touch ? 38 : 30);
        container.add(this.counter);
        puzzleButton(container, side, touch ? 16 : -40, touch ? 430 : 300, touch ? 106 : 76, t('chapel.lock.hint'), touch ? 35 : 26, 'lock-hint', () => void this.hint());
        puzzleButton(container, side, touch ? 139 : 60, touch ? 430 : 300, touch ? 106 : 76, t('chapel.lock.reset'), touch ? 35 : 26, 'lock-reset', () => this.reset());
        if (this.arcade) {
            const best = loadArcadeProgress().fifteenBest;
            container.add(puzzleLabel(scene, side, touch ? -62 : -100, best ? t('chapel.lock.arcade.best').replace('{n}', String(best)) : '', touch ? 28 : 24, { color: UI_GOLD })
                .setName('lock-best'));
            this.note = puzzleLabel(scene, side, touch ? 306 : 240, '', touch ? 29 : 23, { wordWrap: { width: touch ? 450 : 330 }, lineSpacing: 4 }).setName('lock-note');
            container.add(this.note);
        }

        this.paint();
        if (this.solved) return;
        if (this.arcade) return;
        if (!this.said.has('start')) void this.speak(['start', 'plan']);
    }

    private cellPos(index: number) {
        const half = BOARD / 2;
        return {
            x: BOARD_X - half + (index % SIZE) * STEP + TILE / 2,
            y: BOARD_Y - half + Math.floor(index / SIZE) * STEP + TILE / 2,
        };
    }

    private makeTile(value: number, index: number): Tile {
        const { scene } = this;
        const { x, y } = this.cellPos(index);
        const art = this.hasArt(ART.tile) ? scene.add.image(0, 0, ART.tile).setDisplaySize(TILE, TILE) : null;
        const face = scene.add.graphics();
        const label = puzzleLabel(scene, 0, -2, String(value), 54, { color: '#3b2112', stroke: '#f6d792', strokeThickness: 3 });
        const hit = scene.add.rectangle(0, 0, TILE, TILE).setName(`lock-tile-${value}`)
            .setInteractive({ cursor: 'var(--cursor-action)' });
        hit.on('pointerdown', () => this.tap(value));
        const box = scene.add.container(x, y, art ? [art, face, label, hit] : [face, label, hit]);
        this.playfield.add(box);
        return { box, face, art, value };
    }

    private drawTile(tile: Tile): void {
        const placed = inPlace(this.board, tile.value);
        const g = tile.face.clear();
        const h = TILE / 2;
        if (tile.art) {
            // Плашка из картинки: «на месте» — тёплый отсвет и золотая кромка поверх.
            if (placed) {
                g.fillStyle(0xffe08a, 0.18).fillRoundedRect(-h, -h, TILE, TILE, 16);
                g.lineStyle(4, 0xfff0b8, 0.95).strokeRoundedRect(-h + 3, -h + 3, TILE - 6, TILE - 6, 14);
            }
            return;
        }
        g.fillStyle(0x4a2a14).fillRoundedRect(-h, -h + 5, TILE, TILE, 16);
        g.fillStyle(placed ? 0xf0c66a : 0xc99446).fillRoundedRect(-h, -h, TILE, TILE, 16);
        g.lineStyle(3, placed ? 0xfff0b8 : 0x8a5a26).strokeRoundedRect(-h + 4, -h + 4, TILE - 8, TILE - 8, 12);
        g.fillStyle(0x8a5a26);
        for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) g.fillCircle(cx * (h - 14), cy * (h - 14), 3.5);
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
        const plate = this.root;
        this.scene.tweens.add({ targets: plate, scale: plate.scale * 1.02, duration: 120, yoyo: true });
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
        this.scene.tweens.add({ targets: this.root, scale: this.root.scale * 1.02, duration: 120, yoyo: true });
        this.note?.setText(t(record ? 'chapel.lock.arcade.record' : 'chapel.lock.arcade.done').replace('{n}', String(this.moves)));
        if (this.mobile) this.note?.setY(365);
        puzzleButton(this.root, this.mobile ? MOBILE_BOARD.sideX : SIDE_X, this.mobile ? 258 : 150, this.mobile ? 430 : 300, this.mobile ? 106 : 76, t('chapel.lock.arcade.again'), 26, 'lock-again', () => {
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
            if (speaker === 'ksyusha') this.note?.setText(t(key));
            return;
        }
        const wasBusy = this.busy;
        this.busy = true;
        try { await this.services.say(speaker, key); } finally { this.busy = wasBusy || this.solved; }
    }
}
