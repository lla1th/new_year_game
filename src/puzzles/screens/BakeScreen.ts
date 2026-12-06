import { Math as PhaserMath, type GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { createBatch, placeShape, sendTray, toggleNozzle, type BakeFeedback, type BiscuitShape, type Phase, type Station, type TraySlot } from '../logic/bake';

const STAR = Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + index * Math.PI / 5;
    const radius = index % 2 === 0 ? 59 : 28;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
});
const CUTOUTS = {
    star: STAR,
    tree: [[0, -58], [25, -24], [13, -24], [39, 8], [23, 8], [49, 39], [12, 39], [12, 54], [-12, 54], [-12, 39], [-49, 39], [-23, 8], [-39, 8], [-13, -24], [-25, -24]].map(([x, y]) => ({ x, y })),
    bell: [[-43, 36], [-32, 23], [-30, -14], [-19, -36], [-8, -43], [-7, -50], [7, -50], [8, -43], [19, -36], [30, -14], [32, 23], [43, 36], [43, 43], [11, 43], [7, 54], [-7, 54], [-11, 43], [-43, 43]].map(([x, y]) => ({ x, y })),
};
const CUTTERS: readonly BiscuitShape[] = ['bell', 'star', 'tree'];
const SLOTS: readonly TraySlot[] = [0, 1, 2];
const STATIONS: readonly Station[] = ['oven', 'glazer', 'dispatch'];
const POSITIONS: Record<Phase, number> = { raw: -390, baked: -130, glazed: 130, delivered: 390 };
const t = (id: string) => getGameData()?.texts.t(`factory.bake.${id}`) ?? id;

export class BakeScreen extends OverlayScreen {
    private batch = createBatch();
    private selected: BiscuitShape | null = null;
    private moving = false;
    private slots: { plate: GameObjects.Rectangle; biscuit: GameObjects.Graphics; label: GameObjects.Text }[] = [];
    private cutters = new Map<BiscuitShape, GameObjects.Rectangle>();
    private stations = new Map<Station, GameObjects.Rectangle>();
    private info!: GameObjects.Text;
    private tray!: GameObjects.Container;

    isSolved(): boolean { return this.batch.phase === 'delivered'; }

    create(container: GameObjects.Container): void {
        const scene = this.scene;
        this.moving = false;
        this.cutters.clear();
        this.stations.clear();
        const caption = { fontFamily: 'Georgia, serif', color: '#fff3d4' };
        const label = (x: number, y: number, value: string, size: number, color = caption.color) =>
            scene.add.text(x, y, value, { ...caption, color, align: 'center', fontSize: `${size}px` }).setOrigin(0.5);

        container.add(scene.add.rectangle(0, -7, 1114, 736, 0x302019, 0.87).setStrokeStyle(3, 0xad784f));
        container.add(label(0, -331, t('title'), 40));
        container.add(scene.add.rectangle(0, -230, 990, 132, 0xf0dcac).setStrokeStyle(3, 0xb98246));
        container.add(label(0, -270, t('order_title'), 27, '#432b20'));
        container.add(label(0, -229, t('order_shapes'), 25, '#432b20'));
        container.add(label(0, -193, t('order_glaze'), 25, '#432b20'));
        container.add(scene.add.rectangle(0, -61, 781, 158, 0x705349).setStrokeStyle(3, 0xc49972));

        this.slots = SLOTS.map(index => {
            const x = (index - 1) * 252;
            const plate = scene.add.rectangle(x, -61, 230, 137, 0x302219).setStrokeStyle(2, 0x9b785e)
                .setInteractive({ cursor: 'var(--cursor-action)' }).setName(`bake-slot-${index}`);
            plate.on('pointerdown', () => this.useSlot(index));
            const biscuit = scene.add.graphics({ x, y: -76 });
            const slotLabel = label(x, -9, '', 22);
            container.add([plate, biscuit, slotLabel]);
            return { plate, biscuit, label: slotLabel };
        });

        const button = (x: number, y: number, width: number, value: string, name: string, action: () => void) => {
            const plate = scene.add.rectangle(x, y, width, 52, 0x673d29).setStrokeStyle(2, 0xc49456)
                .setInteractive({ cursor: 'var(--cursor-action)' }).setName(name);
            plate.on('pointerdown', () => { if (!this.moving && !this.isSolved()) action(); });
            container.add([plate, label(x, y, value, 25)]);
            return plate;
        };
        CUTTERS.forEach((shape, index) => {
            const plate = button((index - 1) * 252, 50, 230, t(shape), `bake-shape-${shape}`, () => {
                if (this.batch.phase !== 'raw') return;
                this.selected = shape;
                this.refresh('place');
            });
            this.cutters.set(shape, plate);
        });

        this.info = label(0, 122, '', 25).setName('bake-feedback');
        container.add(this.info);
        const belt = scene.add.graphics().lineStyle(24, 0x211710).lineBetween(-430, 199, 430, 199);
        belt.lineStyle(2, 0x9b785e).lineBetween(-430, 187, 430, 187).lineBetween(-430, 211, 430, 211);
        for (let x = -418; x <= 420; x += 22) belt.lineBetween(x, 189, x, 209);
        container.add(belt);
        container.add(label(POSITIONS.raw, 260, t('bench'), 25));
        STATIONS.forEach((station, index) => {
            const x = (index + 1) * 260 + POSITIONS.raw;
            const machine = scene.add.rectangle(x, 194, 110, 75, 0x774d39).setStrokeStyle(3, 0xbb8652);
            const aperture = scene.add.rectangle(x, 198, 76, 35, 0x38271e);
            const glyph = label(x, 198, ['≈', '⋮', '✓'][index], 25, '#f5cb91');
            container.add([machine, aperture, glyph]);
            this.stations.set(station, button(x, 260, 237, t(station), `bake-${station}`, () => this.runStation(station)));
        });
        this.tray = scene.add.container(POSITIONS[this.batch.phase], 201, [
            scene.add.rectangle(0, 0, 71, 23, 0xba9477).setStrokeStyle(2, 0xf1d1a2),
            ...[-21, 0, 21].map(x => scene.add.circle(x, -2, 6, 0xe9b870)),
        ]).setName('bake-tray');
        container.add(this.tray);
        button(0, 328, 284, t('reset'), 'bake-reset', () => {
            this.batch = createBatch();
            this.selected = null;
            this.tray.x = POSITIONS.raw;
            this.refresh('raw');
        });
        this.refresh(this.batch.phase);
    }

    private useSlot(index: TraySlot): void {
        if (this.moving) return;
        if (this.batch.phase === 'raw' && this.selected) this.batch = placeShape(this.batch, index, this.selected);
        if (this.batch.phase === 'baked') this.batch = toggleNozzle(this.batch, index);
        this.refresh(this.batch.phase);
    }

    private runStation(station: Station): void {
        const result = sendTray(this.batch, station);
        const moved = result.batch !== this.batch;
        this.batch = result.batch;
        this.refresh(result.feedback);
        if (!moved) return;
        this.selected = null;
        this.moving = true;
        this.scene.tweens.add({
            targets: this.tray, x: POSITIONS[this.batch.phase], duration: 380,
            onComplete: () => {
                this.moving = false;
                if (!this.isSolved()) return;
                this.services.sfx('sfx_solve');
                this.solve();
            },
        });
    }

    private refresh(message: BakeFeedback | 'place'): void {
        const { phase, shapes, nozzles } = this.batch;
        this.info.setText(t(message));
        this.slots.forEach(({ plate, biscuit, label }, index) => {
            const shape = shapes[index];
            const glazed = nozzles[index] && (phase === 'glazed' || phase === 'delivered');
            plate.setStrokeStyle(3, nozzles[index] ? 0xeed29d : 0x9b785e);
            biscuit.clear();
            if (shape) {
                const points = CUTOUTS[shape].map(({ x, y }) => new PhaserMath.Vector2(x * 0.64, y * 0.64));
                biscuit.fillStyle(glazed ? 0xffe6be : phase === 'raw' ? 0xe5bb85 : 0xad633b).fillPoints(points, true);
                biscuit.lineStyle(3, 0x8c4c30).strokePoints(points, true);
            }
            label.setText(phase === 'baked' ? t(nozzles[index] ? 'nozzle_on' : 'nozzle_off')
                : phase === 'raw' ? t(shape ?? 'empty_slot')
                    : t(glazed ? 'iced' : 'plain'));
            if (phase === 'raw' || phase === 'baked') plate.setInteractive({ cursor: 'var(--cursor-action)' });
            else plate.disableInteractive();
        });
        for (const [shape, plate] of this.cutters) {
            plate.setFillStyle(shape === this.selected && phase === 'raw' ? 0x9c5d31 : 0x673d29);
            plate.setAlpha(phase === 'raw' ? 1 : 0.45);
            if (phase === 'raw') plate.setInteractive({ cursor: 'var(--cursor-action)' });
            else plate.disableInteractive();
        }
        this.stations.get('oven')?.setFillStyle(phase === 'raw' ? 0x9c5d31 : 0x673d29);
        this.stations.get('glazer')?.setFillStyle(phase === 'baked' ? 0x9c5d31 : 0x673d29);
        this.stations.get('dispatch')?.setFillStyle(phase === 'glazed' ? 0x9c5d31 : 0x673d29);
    }
}
