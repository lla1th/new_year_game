import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { canSubmit, createSacks, LABELS, moveLabel, submit, taste, type SackLabel } from '../logic/sacks';

const X: Record<SackLabel, number> = { sugar: -332, salt: 0, mix: 332 };
const SLOT_Y = -39;
const TRAY_Y = 228;
const CARD_WIDTH = 230;
const CARD_HEIGHT = 62;
const t = (key: string) => getGameData()?.texts.t(key) ?? key;
const labelText = (label: SackLabel) => t(`factory.sacks.label.${label}`);

interface SackControls {
    slot: GameObjects.Rectangle;
    tray: GameObjects.Rectangle;
    taste: GameObjects.Text;
    grain: GameObjects.Graphics;
    card: GameObjects.Rectangle;
    caption: GameObjects.Text;
}

export class SacksScreen extends OverlayScreen {
    readonly closeStyle = { color: '#f4e3bf', backgroundColor: '#304943', stroke: '#263e39', strokeThickness: 2 };
    private state = createSacks();
    private selected: SackLabel | null = null;
    private readonly controls = new Map<SackLabel, SackControls>();
    private info: GameObjects.Text;
    private doneButton: GameObjects.Text;
    private returnButton: GameObjects.Text;

    isSolved(): boolean { return this.state.solved; }

    create(container: GameObjects.Container): void {
        const { add } = this.scene;
        const board = add.graphics();
        board.fillStyle(0x263e39, 0.9).fillRoundedRect(-594, -394, 1188, 788, 8);
        board.lineStyle(2, 0x7d8b63).strokeRoundedRect(-576, -376, 1152, 752, 5);
        board.fillStyle(0x685544).fillRoundedRect(-534, 62, 1068, 126, 16);
        board.fillStyle(0x3c3028).fillRoundedRect(-534, 183, 1068, 88, 14);
        board.lineStyle(2, 0xa5815c).strokeRoundedRect(-534, 183, 1068, 88, 14);
        container.add(board);

        container.add(add.text(0, -326, t('factory.sacks.title'), {
            fontFamily: 'Georgia, serif', fontSize: '32px', color: '#f5e5c4', align: 'center', wordWrap: { width: 900 },
        }).setOrigin(0.5));
        container.add(add.text(0, -272, t('factory.sacks.instructions'), {
            fontFamily: 'sans-serif', fontSize: '24px', color: '#d9dfc5', align: 'center', wordWrap: { width: 1000 },
        }).setOrigin(0.5));
        this.info = add.text(0, -218, '', { fontFamily: 'Georgia, serif', fontSize: '26px', color: '#f6bf8c' }).setOrigin(0.5);
        container.add(this.info);

        for (const label of LABELS) this.createSack(container, label);

        // Cards sit above the fixed drop targets so their artwork can move without moving hit areas.
        for (const { card, caption } of this.controls.values()) container.add([card, caption]);

        this.returnButton = this.createButton(container, -220, 320, t('factory.sacks.return'), 'sacks-return', () => {
            if (this.selected) this.place(null);
        });
        this.doneButton = this.createButton(container, 220, 320, t('factory.sacks.done'), 'sacks-done', () => this.onDone());
        this.refresh();
    }

    private createSack(container: GameObjects.Container, label: SackLabel): void {
        const { add } = this.scene;
        const x = X[label];
        const cloth = add.graphics({ x });
        cloth.fillStyle(0x342c28, 0.45).fillEllipse(7, 90, 280, 46);
        cloth.fillStyle(0x624737).fillRoundedRect(-133, -161, 266, 259, 64);
        cloth.fillStyle(0xbe905c).fillRoundedRect(-126, -159, 248, 248, 58);
        cloth.lineStyle(3, 0x8e6346).strokeRoundedRect(-115, -149, 226, 225, 48);
        cloth.fillStyle(0xddb77d).fillRoundedRect(-94, -177, 186, 36, 12);
        cloth.fillStyle(0x856445).fillEllipse(-2, -169, 166, 16);
        cloth.fillStyle(0x6a4836).fillRoundedRect(-104, -153, 207, 10, 4);
        cloth.fillStyle(0xf5dfad).fillRoundedRect(-102, -130, 204, 39, 3);
        for (const stitchX of [-94, 94]) cloth.fillStyle(0xab754f).fillRect(stitchX - 2, -125, 4, 29);
        const sewn = add.text(x, -110, labelText(label), {
            fontFamily: 'Georgia, serif', fontSize: '22px', color: '#573c2b', fontStyle: 'bold',
        }).setOrigin(0.5);

        const slot = add.rectangle(x, SLOT_Y, CARD_WIDTH, CARD_HEIGHT, 0x91694c)
            .setStrokeStyle(2, 0x6c4d39).setName(`sacks-slot-${label}`);
        slot.on('pointerdown', () => {
            if (this.selected) this.place(label);
            else this.select(this.state.placements[label]);
        });
        const slotCaption = add.text(x, SLOT_Y, t('factory.sacks.slot'), {
            fontFamily: 'sans-serif', fontSize: '20px', color: '#fff2d5',
        }).setOrigin(0.5);
        const tray = add.rectangle(x, TRAY_Y, CARD_WIDTH, CARD_HEIGHT, 0x4e3c30)
            .setStrokeStyle(2, 0x6f533e).setName(`sacks-card-${label}`);
        tray.on('pointerdown', () => this.select(label));
        const card = add.rectangle(x, TRAY_Y, CARD_WIDTH - 4, CARD_HEIGHT - 4, 0xf1d49b);
        const caption = add.text(x, TRAY_Y, labelText(label), {
            fontFamily: 'Georgia, serif', fontSize: '23px', color: '#3e332a', fontStyle: 'bold',
        }).setOrigin(0.5);
        const grain = add.graphics({ x, y: 42 });
        container.add([cloth, sewn, slot, slotCaption, tray, grain]);

        const taste = this.createButton(container, x, 125, t('factory.sacks.taste'), `sacks-taste-${label}`, () => this.onTaste(label));
        this.controls.set(label, { slot, tray, taste, grain, card, caption });
    }

    private createButton(container: GameObjects.Container, x: number, y: number, caption: string, name: string, press: () => void): GameObjects.Text {
        const button = this.scene.add.text(x, y, caption, {
            fontFamily: 'sans-serif', fontSize: '24px', color: '#ffefd1', backgroundColor: '#35534a', padding: { x: 23, y: 12 },
        }).setOrigin(0.5).setName(name);
        button.on('pointerdown', press);
        container.add(button);
        return button;
    }

    private setEnabled(control: GameObjects.Rectangle | GameObjects.Text, enabled: boolean): void {
        if (enabled) control.setInteractive({ cursor: 'var(--cursor-action)' });
        else control.disableInteractive();
    }

    private select(label: SackLabel | null): void {
        this.selected = this.selected === label ? null : label;
        this.refresh();
    }

    private place(sack: SackLabel | null): void {
        if (!this.selected) return;
        this.state = moveLabel(this.state, this.selected, sack);
        this.selected = null;
        this.refresh();
    }

    private refresh(): void {
        const { tasted, solved, error, placements } = this.state;
        this.info.setText(error ? t(`factory.sacks.${error}`) : '');

        for (const [label, { slot, tray, taste, grain, card, caption }] of this.controls) {
            const target = LABELS.find(sack => placements[sack] === label);
            const cardX = target ? X[target] : X[label];
            const cardY = target ? SLOT_Y : TRAY_Y;
            const selected = this.selected === label;
            card.setPosition(cardX, cardY).setFillStyle(selected ? 0xfbeaaf : 0xf1d49b)
                .setStrokeStyle(selected ? 4 : 2, selected ? 0x8dd9bc : 0xb88a59);
            caption.setPosition(cardX, cardY);
            this.setEnabled(tray, !solved && !target);

            const canUseSlot = !solved && Boolean(this.selected || placements[label]);
            slot.setStrokeStyle(this.selected ? 4 : 2, this.selected ? 0x8dd9bc : 0x6c4d39);
            this.setEnabled(slot, canUseSlot);

            grain.clear();
            if (tasted?.sack === label) {
                this.drawGrain(grain, tasted.grain);
                taste.setText(t(`factory.sacks.sample.${tasted.grain}`)).setAlpha(1).setBackgroundColor('#5b4533');
            } else {
                taste.setText(t('factory.sacks.taste')).setAlpha(tasted ? 0.45 : 1).setBackgroundColor('#35534a');
            }
            this.setEnabled(taste, !tasted && !solved);
        }

        const canReturn = !solved && LABELS.some(sack => this.selected !== null && placements[sack] === this.selected);
        this.returnButton.setAlpha(canReturn ? 1 : 0.45);
        this.setEnabled(this.returnButton, canReturn);
        this.doneButton.setAlpha(canSubmit(this.state) || solved ? 1 : 0.45).setBackgroundColor(solved ? '#52764c' : '#35534a');
        this.setEnabled(this.doneButton, canSubmit(this.state));
    }

    private drawGrain(graphics: GameObjects.Graphics, grain: 'sugar' | 'salt'): void {
        graphics.fillStyle(0x704f37, 0.65).fillEllipse(2, 18, 68, 23);
        graphics.fillStyle(grain === 'salt' ? 0xd8f4ef : 0xffe6af).lineStyle(2, 0x6d6557);
        graphics.beginPath().moveTo(-18, -7).lineTo(0, -21).lineTo(19, -10)
            .lineTo(20, 9).lineTo(3, 20).lineTo(-16, 11).closePath().fillPath().strokePath();
        graphics.fillStyle(0xffffff, 0.72).fillTriangle(-18, -7, 0, -21, 3, 2);
        graphics.lineStyle(2, 0x6d6557, 0.35).lineBetween(3, 2, 20, 9);
    }

    private onTaste(label: SackLabel): void {
        const sampled = taste(this.state, label);
        if (sampled === this.state || !sampled.tasted) return;
        this.state = sampled;
        this.refresh();
        void this.services.say('spitz', `factory.sacks.tastes.${sampled.tasted.grain}`);
    }

    private onDone(): void {
        const result = submit(this.state);
        if (result === this.state) return;
        this.state = result;
        this.selected = null;
        this.refresh();

        if (result.solved) {
            this.services.sfx('sfx_solve');
            this.scene.time.delayedCall(600, () => this.solve());
            return;
        }

        this.services.progress();
        const { state, note, checkpoint } = this.services;
        if (result.mistakes >= 2 && !state.hasFlag('FACTORY_HINT_NOTED')) {
            state.setFlag('FACTORY_SACKS_HELP');
            state.setFlag('FACTORY_HINT_NOTED');
            void note('NOTE_M3');
            checkpoint();
        }
    }
}
