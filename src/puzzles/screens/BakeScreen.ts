import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { ORDERS, arcadeOrder, arcadeOrderCard, createBatch, placeShape, sendTray, toggleNozzle, type ArcadeOrder, type BakeFeedback, type BakeOrder, type BiscuitShape, type Phase, type Station, type TraySlot } from '../logic/bake';
import { boxText, INK, sprite, statusPill, thing, zone, type Zone } from './fullScene';
import { puzzleButton } from './puzzleStyle';
import { loadArcadeProgress, saveArcadeProgress } from '../../state/SaveService';

const CUTTERS: readonly BiscuitShape[] = ['bell', 'star', 'tree'];
const SLOTS: readonly TraySlot[] = [0, 1, 2];
const STATIONS: readonly Station[] = ['oven', 'glazer', 'dispatch'];
const NEXT_STATION: Partial<Record<Phase, Station>> = { raw: 'oven', baked: 'glazer', glazed: 'dispatch' };
const t = (id: string) => getGameData()?.texts.t(`factory.bake.${id}`) ?? id;

const COOKIES = 'pz_bake_cookies', CUTTER_ART = 'pz_bake_cutters', TRAY = 'pz_bake_tray';
/** Кадры листа печенья: столбцы — формы в порядке CUTTERS, ряды — сырое, печёное, политое. */
const frameOf = (shape: BiscuitShape, baked: boolean, iced: boolean) => CUTTERS.indexOf(shape) + (iced ? 6 : baked ? 3 : 0);

/** Противень лежит на муке; к печи и миске он ездит уменьшенным, готовый остаётся в коробке. */
const FLOUR = { x: 902, y: 616 };
const TRAY_W = 860;
const SLOT_X = [-255, 0, 255];
const HEADING = zone(3.5, 22.5, 18, 29);
const PAPER = zone(28, 68, 12.5, 32.5);
const CUTTER_ZONES: readonly Zone[] = [zone(5, 21, 31, 44), zone(5, 21, 47.5, 60.5), zone(5, 21, 64, 77)];
const STATION_ZONES: Record<Station, Zone> = {
    oven: zone(72.5, 95.5, 12.5, 38), glazer: zone(74, 95, 42.5, 63.5), dispatch: zone(73.5, 97.5, 67.5, 91.5),
};

export class BakeScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'pz_bake_bg';
    readonly art = [COOKIES, CUTTER_ART, TRAY];
    private order = 0;
    /** Мини-игра после прохождения: заказы бесконечные и случайные, счёт хранится отдельно от сохранения. */
    private readonly arcade: boolean;
    private arcadeOrder: ArcadeOrder | null = null;
    private baked = 0;
    private root!: GameObjects.Container;
    private batch = createBatch();
    private selected: BiscuitShape | null = null;
    private moving = false;
    private slots: { hit: GameObjects.Rectangle; well: GameObjects.Graphics; biscuit: GameObjects.Image }[] = [];
    private cutters = new Map<BiscuitShape, ReturnType<typeof thing>>();
    private stations = new Map<Station, ReturnType<typeof thing>>();
    private reset!: ReturnType<typeof puzzleButton>;
    private info!: ReturnType<typeof statusPill>;
    private tray!: GameObjects.Container;
    private effects!: GameObjects.Graphics;

    constructor(arcade = false) {
        super();
        this.arcade = arcade;
        if (!arcade) return;
        this.baked = loadArcadeProgress().bake;
        this.arcadeOrder = arcadeOrder(this.baked);
    }

    private get wanted(): BakeOrder { return this.arcadeOrder ?? ORDERS[this.order]; }

    isSolved(): boolean { return !this.arcade && this.batch.phase === 'delivered'; }

    create(container: GameObjects.Container): void {
        const { scene } = this;
        this.root = container;
        this.moving = false;
        this.cutters.clear();
        this.stations.clear();
        const heading = this.arcade ? t('arcade.title').replace('{n}', String(this.baked + 1)) : t('title') + '   ·   ' + (this.order + 1) + ' / ' + ORDERS.length;
        boxText(container, HEADING, 36, { ...INK, fontStyle: 'bold' }, 'bake-title').set(heading.replace(/\s+·\s+/, '\n'));
        this.createOrder(container);
        STATIONS.forEach(station => this.stations.set(station, thing(container, STATION_ZONES[station], t(station), 32, `bake-${station}`, () => this.runStation(station))));
        CUTTERS.forEach((shape, index) => {
            const z = CUTTER_ZONES[index];
            const button = thing(container, z, t(shape), 32, `bake-shape-${shape}`, () => {
                this.selected = shape;
                this.refresh('place');
            });
            container.add(sprite(scene, CUTTER_ART, index, 124).setPosition(z.cx, z.cy - 8));
            this.cutters.set(shape, button);
        });
        this.effects = scene.add.graphics();
        this.createTray();
        container.add([this.effects, this.tray]);
        this.info = statusPill(container, FLOUR.x, 868, 900, 32, 'bake-feedback');
        this.reset = puzzleButton(container, FLOUR.x, 966, 400, 104, t('reset'), 32, 'bake-reset', () => this.resetBatch());
        this.refresh(this.batch.phase);
    }

    private createTray(): void {
        const { scene } = this;
        this.tray = scene.add.container(FLOUR.x, FLOUR.y).setName('bake-tray');
        const steel = scene.add.image(0, 0, TRAY);
        this.tray.add(steel.setScale(TRAY_W / steel.width));
        this.slots = SLOTS.map(index => {
            const x = SLOT_X[index];
            const hit = scene.add.rectangle(x, 0, 236, 270).setName(`bake-slot-${index}`);
            const well = scene.add.graphics({ x });
            const biscuit = sprite(scene, COOKIES, 0, 200).setX(x);
            hit.on('pointerdown', () => this.useSlot(index));
            this.tray.add([hit, well, biscuit]);
            return { hit, well, biscuit };
        });
    }

    /** Листок заказа: строки разной длины стоят друг под другом и целиком помещаются на бумаге. */
    private createOrder(container: GameObjects.Container): void {
        const order = this.arcadeOrder
            ? { title: t(this.arcadeOrder.clues ? 'arcade.card_riddle' : 'arcade.card'), ...arcadeOrderCard(this.arcadeOrder, t) }
            : { title: t(this.order ? 'second_title' : 'order_title'), shapes: t(this.order ? 'second_shapes' : 'order_shapes'), glaze: t(this.order ? 'second_glaze' : 'order_glaze') };
        const line = (value: string, size: number, name: string, bold = false) => {
            const text = boxText(container, PAPER, size, bold ? { ...INK, fontStyle: 'bold' } : INK, name);
            text.set(value);
            return text.text;
        };
        const lines = [line(order.title, 34, '', true), line(order.shapes, 32, 'bake-order-shapes'), line(order.glaze, 32, 'bake-order-glaze')];
        const total = lines.reduce((sum, text) => sum + text.height, 0);
        const fit = Math.min(1, PAPER.h / total);
        let y = PAPER.cy - total * fit / 2;
        for (const text of lines) {
            text.setScale(fit).setY(y + text.height * fit / 2);
            y += text.height * fit;
        }
    }

    private resetBatch(): void {
        this.batch = createBatch();
        this.selected = null;
        this.tray.setPosition(FLOUR.x, FLOUR.y).setScale(1).setAlpha(1);
        this.refresh('raw');
    }

    private useSlot(index: TraySlot): void {
        if (this.moving) return;
        const { phase } = this.batch;
        if (phase === 'raw' && this.selected) this.batch = placeShape(this.batch, index, this.selected);
        if (phase === 'baked') this.batch = toggleNozzle(this.batch, index);
        this.refresh(phase === 'raw' && this.selected ? 'place' : phase);
        const biscuit = this.slots[index].biscuit;
        this.scene.tweens.killTweensOf(biscuit);
        const scale = 200 / biscuit.width;
        this.scene.tweens.add({ targets: biscuit.setScale(scale * .86), scale, duration: 210, ease: 'Back.Out' });
    }

    private runStation(station: Station): void {
        if (this.moving || this.isSolved()) return;
        const result = sendTray(this.batch, station, this.wanted);
        if (result.batch === this.batch) {
            this.refresh(result.feedback);
            this.slots.forEach(({ well }, i) => {
                const shape = this.batch.shapes[i];
                const mark = result.feedback === 'missing_shapes' ? !shape
                    : result.feedback === 'wrong_order' ? shape !== this.wanted.shapes[i]
                    : result.feedback === 'wrong_glaze' && this.batch.nozzles[i] !== (shape !== this.wanted.plain);
                if (mark) well.lineStyle(8, 0xff6142).strokeRoundedRect(-108, -118, 216, 236, 26);
            });
            return;
        }
        this.moving = true;
        this.selected = null;
        this.refresh(`moving.${station}`);
        const { cx, cy } = STATION_ZONES[station];
        const away = station === 'dispatch';   // из коробки противень не возвращается
        const travel = { progress: 0 };
        let showsProcessed = false;
        if (station === 'glazer') this.services.sfx('sfx_glaze_flow');
        this.scene.tweens.add({
            targets: travel, progress: 1, duration: station === 'dispatch' ? 850 : 1450,
            onUpdate: () => {
                const p = travel.progress;
                const near = away ? 1 - (1 - p) ** 2.4 : Math.min(1, 1.35 * Math.sin(Math.PI * p));
                this.tray.setPosition(FLOUR.x + (cx - (away ? 90 : 0) - FLOUR.x) * near, FLOUR.y + (cy - FLOUR.y) * near).setScale(1 - .72 * near);
                if (station === 'oven') this.tray.setAlpha(1 - .85 * Math.max(0, near - .6) / .4);
                drawHeat(this.effects, station, near, p, cx, cy);
                if (!showsProcessed && p > 0.5) {
                    showsProcessed = true;
                    this.paintSlots(result.batch.phase);
                }
            },
            onComplete: () => {
                this.effects.clear();
                if (!away) this.tray.setPosition(FLOUR.x, FLOUR.y).setScale(1).setAlpha(1);
                this.batch = result.batch;
                this.moving = false;
                if (this.arcade && this.batch.phase === 'delivered') {
                    this.moving = true;   // кнопки молчат, пока не подъедет новый заказ
                    this.refresh(result.feedback);
                    this.services.sfx('sfx_solve');
                    this.baked = saveArcadeProgress({ bake: this.baked + 1 }).bake;
                    this.scene.time.delayedCall(900, () => {
                        if (!this.root.active) return;
                        this.arcadeOrder = arcadeOrder(this.baked);
                        this.batch = createBatch();
                        this.root.removeAll(true);
                        this.create(this.root);
                    });
                    return;
                }
                if (this.batch.phase === 'delivered' && this.order + 1 < ORDERS.length) {
                    this.order++;
                    this.batch = createBatch();
                    this.services.progress();
                    this.services.sfx('sfx_chime');
                    this.root.removeAll(true);
                    this.create(this.root);
                    return;
                }
                this.refresh(result.feedback);
                if (!this.isSolved()) return;
                this.services.sfx('sfx_solve');
                this.scene.time.delayedCall(500, () => this.solve());
            },
        });
    }

    private paintSlots(phase: Phase): void {
        this.slots.forEach(({ well, biscuit }, index) => {
            const shape = this.batch.shapes[index];
            const nozzle = this.batch.nozzles[index];
            const selectable = phase === 'raw' && this.selected && !this.moving;
            const marked = phase === 'baked' && nozzle;
            well.clear();
            if (selectable || !shape) {
                well.fillStyle(0xfff3d6, selectable ? .34 : .14).fillRoundedRect(-108, -118, 216, 236, 26);
                well.lineStyle(selectable ? 6 : 3, selectable ? 0xffce62 : 0xfff3d6, selectable ? 1 : .5).strokeRoundedRect(-108, -118, 216, 236, 26);
            }
            if (phase === 'baked') {
                // Капля над фигуркой: золотая — её польют глазурью.
                if (marked) well.lineStyle(7, 0xffce62).strokeRoundedRect(-108, -118, 216, 236, 26);
                well.fillStyle(0x5a3b27).fillCircle(78, -90, 27).fillStyle(marked ? 0xfff6df : 0x9a7a5e).fillCircle(78, -84, 13).fillTriangle(78, -110, 66, -89, 90, -89);
            }
            biscuit.setVisible(Boolean(shape));
            if (shape) biscuit.setFrame(frameOf(shape, phase !== 'raw', nozzle && (phase === 'glazed' || phase === 'delivered')));
        });
    }

    private refresh(message: BakeFeedback | 'place' | `moving.${Station}`): void {
        const { phase } = this.batch;
        const interactive = !this.moving && !this.isSolved();
        this.info.set(t(message));
        this.paintSlots(phase);
        for (const { hit } of this.slots) {
            if (interactive && (phase === 'baked' || phase === 'raw' && this.selected)) hit.setInteractive({ cursor: 'var(--cursor-action)' });
            else hit.disableInteractive();
        }
        for (const [shape, button] of this.cutters) button.setState(interactive && phase === 'raw', shape === this.selected);
        for (const [station, button] of this.stations) button.setState(interactive, station === NEXT_STATION[phase]);
        this.reset.setState(interactive);
    }
}

/** Жар из печи и блеск глазури, пока противень рядом. */
function drawHeat(g: GameObjects.Graphics, station: Station, near: number, progress: number, x: number, y: number): void {
    g.clear();
    if (station === 'dispatch') return;
    const color = station === 'oven' ? 0xff9a3d : 0xfff6df;
    for (const [r, alpha] of [[230, .12], [170, .18], [110, .24]] as const) g.fillStyle(color, alpha * near).fillCircle(x, y, r + 10 * Math.sin(progress * 30));
}
