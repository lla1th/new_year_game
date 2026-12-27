import { Scene, GameObjects } from 'phaser';
import { bus } from '../../events';
import { GAME_HEIGHT, GAME_WIDTH, type NoteId, type ItemId, type PartId, type PuzzleId, type SpeakerId } from '../data/types';
import type { Vec2 } from '../nav/geometry';
import { closeResult } from './overlayClose';
import { isPlaceholder } from '../assets/placeholder';
import type { GameStateModel } from '../../state/GameStateModel';
import { getGameData } from '../data/gameData';
import { queueImage } from '../assets/mobile';
import { isTouchDevice } from '../../ui/fullscreen';
import { MOBILE_PUZZLE } from '../../puzzles/screens/mobileLayout';

export const PANEL_W = 1200;
export const PANEL_H = 800;
const PANEL_PADDING = 28;
const FULL_CLOSE = { x: 1690, y: 88 };

/** What an overlay screen may do with the game. */
export interface OverlayServices {
    state: GameStateModel;
    progress(): void;
    checkpoint(): void;
    say(speaker: SpeakerId, key: string): Promise<void>;
    note(id: NoteId): Promise<void>;   // записка «М.» падает с неба поверх экрана
    sfx(name: string): void;   // audio arrives in M4
}

/**
 * Base class of puzzle screens and close-ups. One instance lives until the end of the level,
 * so a puzzle keeps its state between openings.
 */
export abstract class OverlayScreen {
    scene: Scene;
    services: OverlayServices;
    /** A dedicated layout on phones/tablets, not a zoomable camera. */
    get mobile(): boolean { return isTouchDevice(); }
    /** The puzzle is a place of its own: it fills the whole 1920×1080 stage, `create` gets stage coordinates. */
    readonly fullscreen: boolean = false;
    readonly desktopPanelScale: number = 1;
    /** Manifest key of the background picture (else the opener may pass its own). */
    readonly bg?: string;
    /** Manifest keys of the other pictures of this screen. */
    readonly art: readonly string[] = [];
    private finishFn: ((solved: boolean) => void) | null = null;

    /** Build the screen inside `container` (origin = panel centre, panel is PANEL_W×PANEL_H; `fullscreen` — origin = stage corner). */
    abstract create(container: GameObjects.Container): void;

    /**
     * Optional: an inventory item was dropped at game point `p` while this screen is open
     * (only for screens listed in PUZZLES_WITH_ITEMS). Not handled → the item simply stays in its slot.
     */
    dropItem?(itemId: ItemId, p: Vec2): void;

    /** Optional: a Clock part was dropped from the HUD indicator at game point `p` (L08). */
    dropPart?(partId: PartId, p: Vec2): void;

    /** Optional: called once when the screen is closed (`solved` = the result passed to openPuzzle). */
    onClosed?(solved: boolean): void;

    progressCaption?(): string;

    /** Closes the screen; openPuzzle → true. */
    solve(): void { this.finishFn?.(true); }

    /** True once the puzzle is solved (even while its success animation still runs). Close-ups without a puzzle: false. */
    isSolved(): boolean { return false; }

    /** Closes the screen; openPuzzle → false. The puzzle state is kept until the end of the level. */
    close(): void { this.finishFn?.(false); }

    /** @internal called by OverlayScene */
    attach(scene: Scene, services: OverlayServices, finish: ((solved: boolean) => void) | null): void {
        this.scene = scene;
        this.services = services;
        this.finishFn = finish;
    }
}

const factories = new Map<PuzzleId, () => OverlayScreen>();

export function registerScreen(id: PuzzleId, factory: () => OverlayScreen): void {
    factories.set(id, factory);
}

export function createScreen(id: PuzzleId): OverlayScreen | null {
    return factories.get(id)?.() ?? null;
}

export interface OverlaySceneData {
    screen: OverlayScreen;
    services: OverlayServices;
    onFinish: (solved: boolean) => void;
    /** Close-up background picture (manifest key); drawn only if the file was loaded. */
    bgKey?: string;
}

/** Runs on top of LevelScene: dimmed background, panel, close button, and the screen itself. */
export class OverlayScene extends Scene {
    private data_: OverlaySceneData;
    private finished = false;
    private offDrop: (() => void) | null = null;
    /** Pictures this screen brought into memory ('demand' in the manifest): they leave with it. */
    private brought: string[] = [];

    constructor() {
        super('OverlayScene');
    }

    init(data: OverlaySceneData) {
        this.data_ = data;
        this.finished = false;
    }

    private get background(): string | undefined { return this.data_.screen.bg ?? this.data_.bgKey; }

    preload() {
        const { screen } = this.data_;
        // Мини-игры из главного меню запускаются до загрузки общих картинок уровня.
        const wanted = new Set([...screen.art, this.background, 'ui_btn_round', 'ui_icon_close', 'ui_btn_red', 'ui_btn_gold']);
        this.brought = [];
        for (const entry of getGameData()?.manifest.entries ?? []) {
            if (!wanted.has(entry.key) || this.textures.exists(entry.key)) continue;
            queueImage(this, entry, import.meta.env.BASE_URL);
            if (entry.levels.includes('demand')) this.brought.push(entry.key);
        }
    }

    create() {
        const { screen } = this.data_;
        const touch = isTouchDevice();
        if (screen.fullscreen) {
            this.createFullscreen(touch);
            this.start();
            return;
        }
        const dim = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0a0d1e, 0.72)
            .setOrigin(0, 0).setInteractive({ cursor: 'var(--cursor-action)' });
        // A missed tap must not close a puzzle on a phone.
        if (!touch) dim.on('pointerdown', () => this.finish(false));

        const cx = touch ? MOBILE_PUZZLE.x : GAME_WIDTH / 2;
        const cy = touch ? MOBILE_PUZZLE.y : GAME_HEIGHT / 2 - 40;
        const scale = touch ? MOBILE_PUZZLE.scale : screen.desktopPanelScale;
        const panelWidth = (touch ? MOBILE_PUZZLE.width : PANEL_W + 2 * PANEL_PADDING) * scale;
        const panelHeight = (touch ? MOBILE_PUZZLE.height : PANEL_H + 2 * PANEL_PADDING) * scale;
        // The panel swallows clicks so they do not reach the background.
        this.add.rectangle(cx, cy, panelWidth, panelHeight, 0x301a24)
            .setStrokeStyle(6, 0xc89852).setInteractive();
        const bg = this.background;
        if (bg && this.textures.exists(bg) && !isPlaceholder(bg)) {
            const image = this.add.image(cx, cy, bg);
            const width = touch ? panelWidth - 12 : (PANEL_W - 12) * scale;
            const height = touch ? panelHeight - 12 : (PANEL_H - 12) * scale;
            image.setScale(Math.min(width / image.width, height / image.height));
            if (touch) image.setAlpha(.28);
        }
        const container = this.add.container(cx, cy).setScale(scale);

        if (touch) {
            // Dedicated close target in the right gutter, away from the board and the HUD pause button.
            const size = Math.min(196, Math.max(100, Math.ceil(44 / this.canvasScale())));
            this.addClose(GAME_WIDTH - size / 2 - 6, GAME_HEIGHT - size / 2 - 8, size);
        } else {
            this.addClose(cx + panelWidth / 2 - 30, cy - panelHeight / 2 + 30, 76);
        }

        this.start(container);
    }

    /** No panel and no dimming: the picture is the whole stage. Close stands left of the HUD pause button. */
    private createFullscreen(touch: boolean) {
        this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x101427).setOrigin(0, 0).setInteractive();
        const bg = this.background;
        if (bg && this.textures.exists(bg) && !isPlaceholder(bg)) {
            this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, bg).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
        }
        const size = touch ? Math.min(140, Math.max(88, Math.ceil(44 / this.canvasScale()))) : 72;
        this.addClose(FULL_CLOSE.x, FULL_CLOSE.y, size);
    }

    /** Round brass button with a cross (docs/UI_BUTTONS_CHATGPT.md). */
    private addClose(x: number, y: number, size: number) {
        this.add.image(x, y, 'ui_btn_round').setDisplaySize(size, size * 1.02).setDepth(1);
        this.add.image(x, y - size * .02, 'ui_icon_close').setDisplaySize(size * .46, size * .46).setDepth(2);
        const close = this.add.circle(x, y, size / 2).setInteractive({ cursor: 'var(--cursor-action)' }).setName('overlay-close').setDepth(3);
        close.on('pointerdown', () => this.finish(false));
    }

    private canvasScale(): number {
        return this.game.canvas.getBoundingClientRect().width / GAME_WIDTH || 1;
    }

    private start(container = this.add.container(0, 0)) {
        const { screen, services } = this.data_;
        screen.attach(this, services, solved => this.finish(solved));
        screen.create(container);
        const offItem = bus.on('item:drop', ({ itemId, x, y }) => screen.dropItem?.(itemId, { x, y }));
        const offPart = bus.on('part:drop', ({ partId, x, y }) => screen.dropPart?.(partId, { x, y }));
        this.offDrop = () => { offItem(); offPart(); };
        this.events.once('shutdown', () => {
            this.input.resetCursor();
            this.offDrop?.();
            this.offDrop = null;
            // The scene has already destroyed its objects: nothing on screen uses these textures.
            for (const key of this.brought) if (this.textures.exists(key)) this.textures.remove(key);
            this.brought = [];
        });
    }

    private finish(solved: boolean) {
        if (this.finished) return;
        this.finished = true;
        this.data_.screen.attach(this.data_.screen.scene, this.data_.services, null);
        const cb = this.data_.onFinish;
        const result = closeResult(solved, this.data_.screen);   // closing during the success animation still counts
        this.data_.screen.onClosed?.(result);
        this.scene.stop();
        cb(result);
    }
}
