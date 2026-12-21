import type { GameObjects, Input } from 'phaser';
import { isPlaceholder } from '../../game/assets/placeholder';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD, UI_INK } from '../../ui/canvasTheme';
import { canScoop, canSubmit, createSacks, heatSample, isConclusive, LABELS, moveLabel, scoop, submit, type SackLabel } from '../logic/sacks';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { drawBurner, drawGrain, drawSpoon, drawTag, drawWorkbench } from './sacksWorkbench';
import { localPointer } from './mobileLayout';

const SACK_X: Record<SackLabel, number> = { sugar: -305, salt: 0, mix: 305 };
const RACK_X: Record<SackLabel, number> = { sugar: -3, salt: 174, mix: 351 };
const HOOK_Y = -33;
const RACK_Y = 197;
const TAG_WIDTH = 161;
const HEATER_X = -288;
const SPOON_Y = 172;
const SACKS_ART = 'sacks_ingredients';
const t = (id: string) => getGameData()?.texts.t(`factory.sacks.${id}`) ?? id;

type Button = ReturnType<typeof puzzleButton>;
type Card = { piece: GameObjects.Container; paper: GameObjects.Graphics };
interface Station {
    sack: GameObjects.Image | GameObjects.Graphics;
    scoopButton: Button;
    hook: GameObjects.Rectangle;
    rack: GameObjects.Rectangle;
    card: Card;
}
interface LabelPress {
    pointer: number;
    label: SackLabel;
    x: number;
    y: number;
    moved: boolean;
}

export class SacksScreen extends OverlayScreen {
    private state = createSacks(Math.random() < 0.5);
    private selected: SackLabel | null = null;
    private pressed: LabelPress | null = null;
    private busy: 'scooping' | 'heating' | null = null;
    private readonly stations = new Map<SackLabel, Station>();
    private root!: GameObjects.Container;
    private labels!: GameObjects.Container;
    private spoon!: GameObjects.Container;
    private grain!: GameObjects.Graphics;
    private burner!: GameObjects.Graphics;
    private result!: GameObjects.Text;
    private status!: GameObjects.Text;
    private heaterButton!: Button;
    private doneButton!: Button;
    private returnButton!: Button;

    isSolved(): boolean { return this.state.solved; }

    private get sackX() { return this.mobile ? { sugar: -430, salt: 0, mix: 430 } : SACK_X; }
    private get rackX() { return this.mobile ? { sugar: -22, salt: 241, mix: 504 } : RACK_X; }
    private get rackY() { return this.mobile ? 220 : RACK_Y; }
    private get heaterX() { return this.mobile ? -430 : HEATER_X; }
    private get tagWidth() { return this.mobile ? 234 : TAG_WIDTH; }

    create(container: GameObjects.Container): void {
        const { scene } = this;
        this.root = container;
        this.busy = null;
        this.pressed = null;
        this.stations.clear();
        this.labels = scene.add.container();
        const bench = scene.add.graphics();
        drawWorkbench(bench);
        if (this.mobile) bench.setScale(1.27, 1);
        container.add(bench);
        this.createInstructions();
        this.createHeater();
        LABELS.forEach((sack, index) => this.createSack(sack, index));
        container.add(this.labels);
        this.returnButton = puzzleButton(container, this.mobile ? 0 : 21, this.mobile ? 319 : 278, this.mobile ? 335 : 177, this.mobile ? 98 : 52, t('return'), 21, 'sacks-return', () => {
            if (this.selected) this.place(this.selected, null);
        });
        this.doneButton = puzzleButton(container, this.mobile ? 430 : 323, this.mobile ? 319 : 278, this.mobile ? 340 : 264, this.mobile ? 98 : 52, t('done'), 24, 'sacks-done', () => this.check());
        this.status = puzzleLabel(scene, 0, this.mobile ? 389 : 343, '', this.mobile ? 28 : 23, { color: UI_GOLD, wordWrap: { width: this.mobile ? 1300 : 1010 } }).setName('sacks-status');
        container.add(this.status);
        scene.input.on('pointermove', this.onMove, this);
        scene.input.on('pointerup', this.onUp, this);
        scene.input.on('pointerupoutside', this.cancelDrag, this);
        scene.events.once('shutdown', () => {
            scene.input.off('pointermove', this.onMove, this);
            scene.input.off('pointerup', this.onUp, this);
            scene.input.off('pointerupoutside', this.cancelDrag, this);
        });
        this.refresh();
    }

    private createInstructions(): void {
        const { scene } = this;
        const plate = scene.add.graphics();
        plate.fillStyle(0x261822, 0.57).fillRoundedRect(-478, -295, 956, 81, 10);
        plate.fillStyle(0xf0d4a0).fillRoundedRect(-480, -300, 956, 81, 9);
        plate.lineStyle(2, 0xa9774c).strokeRoundedRect(-472, -293, 940, 67, 7);
        if (this.mobile) plate.setScale(1.32, 1.48).setY(139);
        const ink = { color: UI_INK, strokeThickness: 0 };
        this.root.add([
            plate,
            puzzleLabel(scene, 0, this.mobile ? -366 : -343, t('title'), this.mobile ? 46 : 41, { color: UI_GOLD, fontStyle: 'bold' }),
            puzzleLabel(scene, 0, this.mobile ? -282 : -274, t('instructions'), this.mobile ? 31 : 23, { ...ink, fontStyle: 'bold', wordWrap: { width: this.mobile ? 1200 : 950 } }),
            puzzleLabel(scene, 0, this.mobile ? -228 : -245, t('rule'), this.mobile ? 28 : 22, { ...ink, wordWrap: { width: this.mobile ? 1230 : 950 } }),
            puzzleLabel(scene, this.mobile ? 240 : 175, this.mobile ? 158 : 151, t('new_tags'), this.mobile ? 29 : 24, { color: UI_GOLD }),
        ]);
    }

    private createHeater(): void {
        const { scene } = this;
        this.burner = scene.add.graphics({ x: this.heaterX, y: 189 });
        drawBurner(this.burner, 0);
        const spoonArt = scene.add.graphics();
        drawSpoon(spoonArt);
        this.grain = scene.add.graphics();
        this.spoon = scene.add.container(this.heaterX, SPOON_Y, [spoonArt, this.grain]);
        this.result = puzzleLabel(scene, this.heaterX, 237, '', this.mobile ? 30 : 24, { color: UI_GOLD }).setName('sacks-result');
        this.root.add([this.burner, this.spoon, this.result]);
        this.heaterButton = puzzleButton(this.root, this.heaterX, this.mobile ? 319 : 278, this.mobile ? 340 : 241, this.mobile ? 98 : 53, t('heat'), 24, 'sacks-heat', () => this.heat());
    }

    private createSack(label: SackLabel, index: number): void {
        const { scene } = this;
        const x = this.sackX[label];
        const floor = scene.add.graphics();
        floor.fillStyle(0x201722, 0.78).fillEllipse(x, 58, 277, 39);
        let sack: Station['sack'];
        if (scene.textures.exists(SACKS_ART) && !isPlaceholder(SACKS_ART)) {
            sack = scene.add.image(x, 66, SACKS_ART, index).setDisplaySize(279, 279).setOrigin(0.5, 1);
        } else {
            sack = scene.add.graphics({ x, y: 58 });
            sack.fillStyle(0xb78a5a).fillRoundedRect(-125, -211, 250, 214, 55);
            sack.lineStyle(3, 0x7d5039).strokeRoundedRect(-125, -211, 250, 214, 55);
            sack.fillStyle(0x8c5c37).fillRoundedRect(-78, -219, 156, 17, 7);
        }
        const old = this.createCard(t(`label.${label}`), true);
        old.piece.setPosition(x, -102).setAngle([-6, 4, -4][index]);
        const hook = scene.add.rectangle(x, HOOK_Y, this.tagWidth + 10, this.mobile ? 84 : 52, 0x4e372b, 0.75).setName(`sacks-slot-${label}`);
        hook.on('pointerdown', (p: Input.Pointer) => {
            const attached = this.state.placements[label];
            if (this.selected && this.selected !== attached) this.place(this.selected, label);
            else if (attached) this.beginPress(p, attached);
        });
        const hookText = puzzleLabel(scene, x, HOOK_Y, t('slot'), this.mobile ? 27 : 18, { color: '#f5e1b5' });
        const rack = scene.add.rectangle(this.rackX[label], this.rackY, this.tagWidth + 8, this.mobile ? 88 : 50, 0x342527).setName(`sacks-card-${label}`);
        rack.on('pointerdown', (p: Input.Pointer) => this.beginPress(p, label));
        this.root.add([floor, sack, old.piece, hook, hookText, rack]);
        const scoopButton = puzzleButton(this.root, x, 94, this.mobile ? 330 : 210, this.mobile ? 88 : 48, t('scoop'), 23, `sacks-scoop-${label}`, () => this.takeSample(label));
        const card = this.createCard(t(`label.${label}`));
        card.piece.setPosition(this.rackX[label], this.rackY);
        this.labels.add(card.piece);
        this.stations.set(label, { sack, scoopButton, hook, rack, card });
    }

    private createCard(value: string, old = false): Card {
        const { scene } = this;
        const paper = scene.add.graphics();
        drawTag(paper, this.tagWidth, old);
        if (this.mobile) paper.setScale(1, 1.6);
        const title = puzzleLabel(scene, 6, 0, value, this.mobile ? 30 : 19, { color: UI_INK, strokeThickness: 0, fontStyle: 'bold' });
        return { piece: scene.add.container(0, 0, [paper, title]), paper };
    }

    private target(control: GameObjects.Rectangle, enabled: boolean): void {
        if (enabled) control.setInteractive({ cursor: 'var(--cursor-action)' });
        else control.disableInteractive();
    }

    private local(p: Input.Pointer): { x: number; y: number } {
        return localPointer(this.root, p);
    }

    private beginPress(p: Input.Pointer, label: SackLabel): void {
        if (this.pressed || this.state.solved || this.busy || p.rightButtonDown()) return;
        this.pressed = { pointer: p.id, label, ...this.local(p), moved: false };
    }

    private onMove(p: Input.Pointer): void {
        const press = this.pressed;
        if (!press || p.id !== press.pointer || !p.isDown) return;
        const point = this.local(p);
        if (!press.moved) {
            if (Math.hypot(point.x - press.x, point.y - press.y) < (this.mobile ? 22 : 11)) return;
            press.moved = true;
            this.selected = press.label;
            this.refresh();
        }
        const { piece } = this.stations.get(press.label)!.card;
        this.scene.tweens.killTweensOf(piece);
        piece.setPosition(point.x, point.y).setAngle(-4);
        this.labels.bringToTop(piece);
    }

    private onUp(p: Input.Pointer): void {
        const press = this.pressed;
        if (!press || p.id !== press.pointer) return;
        this.pressed = null;
        if (!press.moved) {
            this.selected = this.selected === press.label ? null : press.label;
            this.refresh();
            return;
        }
        const { x, y } = this.local(p);
        const sack = LABELS.find(label => Math.abs(x - this.sackX[label]) < (this.mobile ? 150 : 125) && y >= -196 && y <= 65);
        if (sack || (this.mobile ? x >= -145 && x <= 640 && Math.abs(y - this.rackY) < 50 : x >= -68 && x <= 462 && y >= 169 && y <= 231)) this.place(press.label, sack ?? null);
        else this.refresh(true);
    }

    private cancelDrag(p: Input.Pointer): void {
        if (this.pressed?.pointer !== p.id) return;
        this.pressed = null;
        this.refresh(true);
    }

    private place(label: SackLabel, sack: SackLabel | null): void {
        this.state = moveLabel(this.state, label, sack);
        this.selected = null;
        this.refresh(true);
    }

    private refresh(animate = false): void {
        const { sample, solved, error, placements } = this.state;
        const observation = sample?.observation;
        const enabled = !this.busy && !solved;
        const dragged = this.pressed?.moved ? this.pressed.label : null;
        const allPlaced = LABELS.every(sack => placements[sack] !== null);
        const message = this.busy ?? (solved ? 'solved' : error ?? (!sample ? 'choose' : !observation ? 'unheated'
            : !isConclusive(this.state) ? 'ambiguous' : allPlaced ? 'check' : 'deduce'));
        this.status.setText(t(message));
        this.result.setText(observation ? t(`result.${observation}`) : '');
        this.grain.setVisible(Boolean(sample));
        if (sample) drawGrain(this.grain, observation ?? null);
        this.heaterButton.setState(enabled && Boolean(sample) && !observation, Boolean(sample));
        this.doneButton.setState(canSubmit(this.state) && enabled);
        this.returnButton.setState(enabled && LABELS.some(sack => this.selected && placements[sack] === this.selected));

        for (const [label, { hook, rack, card, scoopButton }] of this.stations) {
            const destination = LABELS.find(sack => placements[sack] === label);
            const selected = this.selected === label;
            const x = destination ? this.sackX[destination] : this.rackX[label];
            const y = destination ? HOOK_Y : this.rackY;
            this.target(hook, enabled && Boolean(this.selected || placements[label]));
            this.target(rack, enabled && !destination);
            hook.setStrokeStyle(2, this.selected && enabled ? 0xf3cb84 : 0xba9467, this.selected ? 1 : 0.67);
            rack.setStrokeStyle(2, 0xa97c57, 0.75);
            scoopButton.setState(enabled && canScoop(this.state));
            scoopButton.caption.setText(sample?.sack === label ? t('sample_taken') : t('scoop'));
            if (sample?.sack === label) scoopButton.caption.setColor(UI_GOLD).setAlpha(1);
            drawTag(card.paper, this.tagWidth, false, selected || solved);
            if (dragged === label) continue;
            this.scene.tweens.killTweensOf(card.piece);
            if (animate && (card.piece.x !== x || card.piece.y !== y)) {
                this.scene.tweens.add({ targets: card.piece, x, y, angle: 0, duration: 180, ease: 'Sine.easeOut' });
            } else card.piece.setPosition(x, y).setAngle(selected ? -2 : 0);
        }
    }

    private takeSample(label: SackLabel): void {
        if (this.busy) return;
        const next = scoop(this.state, label);
        if (next === this.state) return;
        this.state = next;
        this.busy = 'scooping';
        this.selected = null;
        this.pressed = null;
        const { sack } = this.stations.get(label)!;
        this.refresh();
        this.spoon.setPosition(this.sackX[label], -166).setAngle(-18);
        this.root.bringToTop(this.spoon);
        this.scene.tweens.add({ targets: sack, scaleX: sack.scaleX * 1.035, scaleY: sack.scaleY * 0.978, duration: 160, yoyo: true });
        this.scene.tweens.add({
            targets: this.spoon, x: this.heaterX, y: SPOON_Y, angle: 0, duration: 610, ease: 'Sine.easeInOut',
            onComplete: () => { this.busy = null; this.refresh(); },
        });
    }

    private heat(): void {
        if (this.busy) return;
        const next = heatSample(this.state);
        if (next === this.state) return;
        this.busy = 'heating';
        this.pressed = null;
        this.refresh();
        const glow = { elapsed: 0 };
        const observation = next.sample!.observation;
        this.scene.tweens.add({
            targets: glow, elapsed: 1, duration: 1150,
            onUpdate: () => {
                drawBurner(this.burner, glow.elapsed);
                if (glow.elapsed >= 0.73) drawGrain(this.grain, observation);
            },
            onComplete: () => {
                drawBurner(this.burner, 0);
                this.state = next;
                this.busy = null;
                this.refresh();
            },
        });
    }

    private check(): void {
        if (this.busy) return;
        const result = submit(this.state);
        if (result === this.state) return;
        this.state = result;
        this.selected = null;
        this.pressed = null;
        this.refresh();
        if (result.solved) {
            this.services.sfx('sfx_solve');
            this.scene.time.delayedCall(740, () => this.solve());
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
