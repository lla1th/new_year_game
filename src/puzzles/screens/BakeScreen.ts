import { Math as PhaserMath, type GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { ORDER, addShape, glazeBatch, type BiscuitShape } from '../logic/bake';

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
const t = (id: string) => getGameData()?.texts.t(`factory.bake.${id}`) ?? id;

export class BakeScreen extends OverlayScreen {
    private filled = 0;
    private glazed = false;
    private slots: GameObjects.Graphics[] = [];
    private info: GameObjects.Text;
    private finishButton: GameObjects.Container;

    isSolved(): boolean { return this.glazed; }

    create(container: GameObjects.Container): void {
        const scene = this.scene;
        const caption = { fontFamily: 'Georgia, serif', color: '#fff3d4', stroke: '#28150f', strokeThickness: 5 };
        container.add(scene.add.text(0, -315, t('title'), { ...caption, fontSize: '56px' }).setOrigin(0.5));
        this.info = scene.add.text(0, -225, '', { ...caption, fontSize: '33px' }).setOrigin(0.5);
        container.add(this.info);

        this.slots = ORDER.map((_, index) => {
            const x = (index - 1) * 260;
            const slot = scene.add.graphics({ x, y: -70 }).setName(`bake-slot-${index}`);
            container.add([scene.add.rectangle(x, -70, 220, 166, 0x251714, 0.87).setStrokeStyle(3, 0xb77b4b), slot]);
            return slot;
        });

        const button = (x: number, y: number, width: number, label: string, name: string, action: () => void) => {
            const plate = scene.add.rectangle(0, 0, width, 116, 0x67351f).setStrokeStyle(3, 0xb77b4b)
                .setInteractive({ useHandCursor: true });
            const text = scene.add.text(0, 0, label, {
                fontFamily: 'Georgia, serif', fontSize: '35px', color: '#fff3d4',
            }).setOrigin(0.5);
            plate.on('pointerdown', action);
            const group = scene.add.container(x, y, [plate, text]).setName(name);
            container.add(group);
            return group;
        };
        CUTTERS.forEach((shape, index) => {
            button((index - 1) * 260, 119, 232, t(shape), `bake-shape-${shape}`, () => {
                if (this.glazed || glazeBatch(this.filled)) return;
                const next = addShape(this.filled, shape);
                const message = next === this.filled ? 'wrong' : glazeBatch(next) ? 'glaze_ready' : 'pick';
                this.filled = next;
                this.refresh(message);
            });
        });
        button(-230, 270, 416, t('reset'), 'bake-reset', () => {
            if (this.glazed) return;
            this.filled = 0;
            this.refresh('pick');
        });
        this.finishButton = button(230, 270, 416, t('glaze'), 'bake-glaze', () => {
            if (this.glazed || !glazeBatch(this.filled)) return;
            this.glazed = true;
            this.refresh('done');
            this.services.sfx('sfx_solve');
            scene.time.delayedCall(500, () => this.solve());
        });
        this.refresh(glazeBatch(this.filled) ? 'glaze_ready' : 'pick');
    }

    private refresh(message: string): void {
        this.info.setText(t(message));
        this.slots.forEach((slot, index) => {
            const shape = CUTOUTS[ORDER[index]].map(({ x, y }) => new PhaserMath.Vector2(x, y));
            const filled = index < this.filled;
            slot.clear();
            if (filled) slot.fillStyle(0xab5f36).fillPoints(shape, true);
            slot.lineStyle(this.glazed ? 8 : 4, filled ? 0xffd49a : 0xd1a083, filled || index === this.filled ? 1 : 0.45)
                .strokePoints(shape, true);
        });
        this.finishButton.setAlpha(glazeBatch(this.filled) ? 1 : 0.48);
    }
}
