import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD, UI_INK } from '../../ui/canvasTheme';
import { ORDERS, arcadeOrder, arcadeOrderCard, createBatch, placeShape, sendTray, toggleNozzle, type ArcadeOrder, type BakeFeedback, type BakeOrder, type BiscuitShape, type Phase, type Station, type TraySlot } from '../logic/bake';
import { drawBelt, drawBiscuit, drawFactory, drawMachineEffects, drawTray, SLOT_X, STATION_X, TRAY_Y } from './bakeConveyor';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { loadArcadeProgress, saveArcadeProgress } from '../../state/SaveService';

const CUTTERS: readonly BiscuitShape[] = ['bell', 'star', 'tree'];
const SLOTS: readonly TraySlot[] = [0, 1, 2];
const STATIONS: readonly Station[] = ['oven', 'glazer', 'dispatch'];
const NEXT_STATION: Partial<Record<Phase, Station>> = { raw: 'oven', baked: 'glazer', glazed: 'dispatch' };
const t = (id: string) => getGameData()?.texts.t(`factory.bake.${id}`) ?? id;

type Button = ReturnType<typeof puzzleButton>;

export class BakeScreen extends OverlayScreen {
    private order = 0;
    /** Мини-игра после прохождения: заказы бесконечные и случайные, счёт хранится отдельно от сохранения. */
    private readonly arcade: boolean;
    private arcadeOrder: ArcadeOrder | null = null;
    private baked = 0;
    private root!: GameObjects.Container;
    private batch = createBatch();
    private selected: BiscuitShape | null = null;
    private moving = false;
    private slots: { hit: GameObjects.Rectangle; well: GameObjects.Graphics; biscuit: GameObjects.Graphics }[] = [];
    private cutters = new Map<BiscuitShape, Button>();
    private stations = new Map<Station, Button>();
    private reset!: Button;
    private info!: GameObjects.Text;
    private tray!: GameObjects.Container;
    private belt!: GameObjects.Graphics;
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
        if (this.mobile) { this.createMobile(container, heading); return; }
        container.add(puzzleLabel(scene, 0, -331, heading, 43, { color: UI_GOLD, fontStyle: 'bold' }).setName('bake-title'));
        this.createOrderCard(container);

        const factory = scene.add.graphics();
        drawFactory(factory);
        this.belt = scene.add.graphics();
        this.effects = scene.add.graphics();
        this.createTray(STATION_X[this.batch.phase], TRAY_Y);
        container.add([factory, this.belt, this.effects, this.tray]);
        drawBelt(this.belt, this.tray.x - STATION_X.raw);
        container.add(puzzleLabel(scene, STATION_X.raw, 235, t('bench'), 25, { color: UI_GOLD }));
        STATIONS.forEach((station, index) => {
            const x = STATION_X.raw + (index + 1) * (STATION_X.baked - STATION_X.raw);
            this.stations.set(station, puzzleButton(container, x, 235, 230, 48, t(station), 24, `bake-${station}`, () => this.runStation(station)));
        });
        CUTTERS.forEach((shape, index) => {
            const x = -377 + index * 189;
            const button = puzzleButton(container, x, 286, 176, 47, t(shape), 22, `bake-shape-${shape}`, () => {
                this.selected = shape;
                this.refresh('place');
            });
            button.caption.x += 17;
            button.fitTo(118);
            const icon = scene.add.graphics({ x: x - 66, y: 286 }).setScale(0.39);
            drawBiscuit(icon, shape, false, false);
            container.add(icon);
            this.cutters.set(shape, button);
        });
        this.reset = puzzleButton(container, 380, 286, 254, 47, t('reset'), 23, 'bake-reset', () => this.resetBatch());
        this.info = puzzleLabel(scene, 0, 330, '', 24, {
            color: UI_GOLD, wordWrap: { width: 1000 },
        }).setName('bake-feedback');
        container.add(this.info);
        this.refresh(this.batch.phase);
    }

    private createTray(x: number, y: number, scale = 1): void {
        const { scene } = this;
        this.tray = scene.add.container(x, y).setScale(scale).setName('bake-tray');
        const steel = scene.add.graphics();
        drawTray(steel);
        this.tray.add(steel);
        this.slots = SLOTS.map(index => {
            const x = SLOT_X[index];
            const hit = scene.add.rectangle(x, 0, 61, 58).setName(`bake-slot-${index}`);
            const well = scene.add.graphics({ x });
            const biscuit = scene.add.graphics({ x, y: -3 });
            hit.on('pointerdown', () => this.useSlot(index));
            this.tray.add([hit, well, biscuit]);
            return { hit, well, biscuit };
        });
    }

    /** A stationary, enlarged tray: the production steps stay identical, without tiny moving targets. */
    private createMobile(container: GameObjects.Container, heading: string): void {
        const { scene } = this;
        const left = -338, right = 338;
        container.add(puzzleLabel(scene, left, -373, heading, 39, { color: UI_GOLD, wordWrap: { width: 650 } }).setName('bake-title'));
        const card = scene.add.rectangle(left, -216, 640, 262, 0xebcea0).setStrokeStyle(3, 0xac7449);
        container.add(card);
        const order = this.arcadeOrder
            ? { title: t(this.arcadeOrder.clues ? 'arcade.card_riddle' : 'arcade.card'), ...arcadeOrderCard(this.arcadeOrder, t) }
            : { title: t(this.order ? 'second_title' : 'order_title'), shapes: t(this.order ? 'second_shapes' : 'order_shapes'), glaze: t(this.order ? 'second_glaze' : 'order_glaze') };
        const ink = { color: UI_INK, strokeThickness: 0, wordWrap: { width: 610 } };
        const lines = [
            puzzleLabel(scene, left, 0, order.title, 33, { ...ink, fontStyle: 'bold' }),
            puzzleLabel(scene, left, 0, order.shapes, 31, ink).setName('bake-order-shapes'),
            puzzleLabel(scene, left, 0, order.glaze, 29, ink).setName('bake-order-glaze'),
        ];
        // Подсказки разной длины: ставим строки друг под другом, а не на заранее заданные места.
        const fit = Math.min(1, 244 / lines.reduce((sum, line) => sum + line.height, 0));
        let y = -216 - lines.reduce((sum, line) => sum + line.height, 0) * fit / 2;
        for (const line of lines) {
            line.setScale(fit).setY(y + line.height * fit / 2);
            y += line.height * fit;
        }
        container.add(lines);
        container.add(scene.add.rectangle(left, 55, 640, 260, 0x4d302e).setStrokeStyle(3, 0xc18a58));
        this.belt = scene.add.graphics().setVisible(false);
        this.effects = scene.add.graphics().setVisible(false);
        this.createTray(left, 52, 2.95);
        container.add([this.belt, this.effects, this.tray]);
        CUTTERS.forEach((shape, i) => {
            const x = left + (i - 1) * 213;
            const button = puzzleButton(container, x, 275, 198, 155, t(shape), 31, `bake-shape-${shape}`, () => {
                this.selected = shape;
                this.refresh('place');
            });
            button.caption.y += 41;
            button.fitTo(175);
            const icon = scene.add.graphics({ x, y: 245 }).setScale(.9);
            drawBiscuit(icon, shape, false, false);
            container.add(icon);
            this.cutters.set(shape, button);
        });
        STATIONS.forEach((station, i) => {
            this.stations.set(station, puzzleButton(container, right, -285 + 132 * i, 570, 112, t(station), 38, `bake-${station}`, () => this.runStation(station)));
        });
        this.reset = puzzleButton(container, right, 332, 570, 108, t('reset'), 32, 'bake-reset', () => this.resetBatch());
        this.info = puzzleLabel(scene, right, 157, '', 32, {
            color: UI_GOLD, wordWrap: { width: 575 },
        }).setName('bake-feedback');
        container.add(this.info);
        this.refresh(this.batch.phase);
    }

    private resetBatch(): void {
        this.batch = createBatch();
        this.selected = null;
        this.tray.x = this.mobile ? -338 : STATION_X.raw;
        drawBelt(this.belt, 0);
        this.refresh('raw');
    }

    private createOrderCard(layer: GameObjects.Container): void {
        const { scene } = this;
        const card = scene.add.graphics();
        card.fillStyle(0x291716, 0.6).fillRoundedRect(-496, -280, 1000, 114, 7);
        card.fillStyle(0xebcea0).fillRoundedRect(-502, -286, 1000, 114, 7);
        card.lineStyle(2, 0xac7449).strokeRoundedRect(-493, -279, 982, 100, 6);
        for (const x of [-477, 473]) {
            card.fillStyle(0x995734).fillCircle(x, -269, 5);
            card.fillStyle(0xffdf9a).fillCircle(x - 1, -270, 2);
        }
        const ink = { color: UI_INK, strokeThickness: 0 };
        const text = this.arcadeOrder
            ? { title: t(this.arcadeOrder.clues ? 'arcade.card_riddle' : 'arcade.card'), ...arcadeOrderCard(this.arcadeOrder, t) }
            : { title: t(this.order ? 'second_title' : 'order_title'), shapes: t(this.order ? 'second_shapes' : 'order_shapes'), glaze: t(this.order ? 'second_glaze' : 'order_glaze') };
        layer.add([
            card,
            puzzleLabel(scene, 0, -261, text.title, 26, { ...ink, fontStyle: 'bold' }),
            puzzleLabel(scene, 0, -225, text.shapes, 22, ink).setName('bake-order-shapes'),
            puzzleLabel(scene, 0, -196, text.glaze, 22, ink).setName('bake-order-glaze'),
        ]);
    }

    private useSlot(index: TraySlot): void {
        if (this.moving) return;
        const { phase } = this.batch;
        if (phase === 'raw' && this.selected) this.batch = placeShape(this.batch, index, this.selected);
        if (phase === 'baked') this.batch = toggleNozzle(this.batch, index);
        this.refresh(phase === 'raw' && this.selected ? 'place' : phase);
        const biscuit = this.slots[index].biscuit;
        this.scene.tweens.killTweensOf(biscuit);
        this.scene.tweens.add({ targets: biscuit.setScale(0.88), scale: 1, duration: 210, ease: 'Back.Out' });
    }

    private runStation(station: Station): void {
        if (this.moving || this.isSolved()) return;
        const result = sendTray(this.batch, station, this.wanted);
        if (result.batch === this.batch) {
            this.refresh(result.feedback);
            return;
        }
        this.moving = true;
        this.selected = null;
        this.refresh(`moving.${station}`);
        const from = this.tray.x;
        const distance = this.mobile ? 0 : STATION_X[result.batch.phase] - from;
        const travel = { progress: 0 };
        let showsProcessed = false;
        if (station === 'glazer') this.services.sfx('sfx_glaze_flow');
        this.scene.tweens.add({
            targets: travel, progress: 1, duration: station === 'dispatch' ? 850 : 1450,
            onUpdate: () => {
                const p = travel.progress;
                // The belt slows as the tray comes into position under the machine.
                this.tray.x = from + distance * (1 - (1 - p) ** 2.4);
                if (this.mobile) this.tray.setAlpha(1 - .25 * Math.sin(Math.PI * p));
                drawBelt(this.belt, this.tray.x - STATION_X.raw);
                drawMachineEffects(this.effects, this.batch.phase, station, p, this.batch.nozzles, this.tray.x);
                if (!showsProcessed && p > 0.86) {
                    showsProcessed = true;
                    this.paintSlots(result.batch.phase);
                }
            },
            onComplete: () => {
                this.tray.x = this.mobile ? -338 : STATION_X[result.batch.phase];
                this.tray.setAlpha(1);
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
            const color = marked ? 0x9d8b63 : selectable ? 0x70564a : 0x41353d;
            well.clear().fillStyle(color).fillRoundedRect(-28, -22, 56, 46, 7);
            well.lineStyle(marked ? 2 : 1, marked ? 0xffe6a7 : selectable ? 0xe7ad65 : 0x997064, 0.88)
                .strokeRoundedRect(-27, -21, 54, 44, 7);
            if (phase === 'baked') well.fillStyle(marked ? 0xffe8a9 : 0x2d2327).fillCircle(22, 17, 4);
            biscuit.clear();
            if (shape) drawBiscuit(biscuit, shape, phase !== 'raw', nozzle && (phase === 'glazed' || phase === 'delivered'));
        });
    }

    private refresh(message: BakeFeedback | 'place' | `moving.${Station}`): void {
        const { phase, nozzles } = this.batch;
        const interactive = !this.moving && !this.isSolved();
        this.info.setText(t(message));
        this.paintSlots(phase);
        drawMachineEffects(this.effects, phase, undefined, 0, nozzles);
        for (const { hit } of this.slots) {
            if (interactive && (phase === 'baked' || phase === 'raw' && this.selected)) hit.setInteractive({ cursor: 'var(--cursor-action)' });
            else hit.disableInteractive();
        }
        for (const [shape, button] of this.cutters) button.setState(interactive && phase === 'raw', shape === this.selected);
        for (const [station, button] of this.stations) button.setState(interactive, station === NEXT_STATION[phase]);
        this.reset.setState(interactive);
    }
}
