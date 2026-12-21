import type { GameObjects, Input } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import { boltReleased, canPlace, GEARS_LEVEL, INITIAL_RINGS, lockState, spin, turnRing,
    type GearSize, type Placement, type Ring, type RingOffsets } from '../logic/gears';
import { createGear, drawAxle, drawBolt, drawDialBase, drawRack, drawRing, RING_ANGLE, RING_RADII, RING_WIDTH } from './cabinetMechanism';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { localPointer } from './mobileLayout';

const UNIT = 48;
const AXLE_Y = -110;
const RACK_Y = 249;
const RACK_X = [-226, -77, 77, 226];
const TRAY_RADII = { 1: 27, 2: 32, 3: 38 };
const DIAL_X = -184;
const DIAL_Y = 25;
const RINGS: readonly Ring[] = [0, 1, 2];
const t = (id: string) => getGameData()?.texts.t(`chapel.gears.${id}`) ?? id;

type Source = { size: GearSize; peg?: string; pocket?: number };
type Press = { source: Source; pointer: number; x: number; y: number; ghost?: GameObjects.Container };
type Button = ReturnType<typeof puzzleButton>;

const boardPoint = (x: number, y: number) => ({ x: x * UNIT, y: AXLE_Y + y * UNIT });

export class GearsScreen extends OverlayScreen {
    private placement: Placement = {};
    private offsets: RingOffsets = INITIAL_RINGS;
    private exposed = false;
    private released = false;
    private busy = false;
    private selected: Source | null = null;
    private press: Press | null = null;
    private root!: GameObjects.Container;
    private stage!: GameObjects.Container;
    private pieces!: GameObjects.Container;
    private message!: GameObjects.Text;
    private crankButton!: Button;
    private gears = new Map<string, GameObjects.Container>();
    private bands = new Map<Ring, GameObjects.Graphics>();
    private bolt!: GameObjects.Graphics;
    private boltButton!: Button;

    isSolved(): boolean { return this.released; }
    private get rackY() { return this.mobile ? 229 : RACK_Y; }

    create(container: GameObjects.Container): void {
        this.root = container;
        this.stage = this.scene.add.container();
        this.root.add(this.stage);
        this.busy = false;
        this.press = null;
        this.selected = null;
        this.drawStage();
        const { input, events } = this.scene;
        input.on('pointermove', this.onMove, this);
        input.on('pointerup', this.onUp, this);
        input.on('pointerupoutside', this.cancelPress, this);
        events.once('shutdown', () => {
            input.off('pointermove', this.onMove, this);
            input.off('pointerup', this.onUp, this);
            input.off('pointerupoutside', this.cancelPress, this);
        });
    }

    private drawStage(): void {
        this.stage.removeAll(true);
        const { scene, stage } = this;
        const title = puzzleLabel(scene, 0, this.mobile ? -373 : -300, t('title'), this.mobile ? 48 : 40, { color: UI_GOLD, fontStyle: 'bold' });
        const instructions = puzzleLabel(scene, 0, this.mobile ? -313 : -247, t(this.exposed ? 'rings_rule' : 'intro'), this.mobile ? 32 : 23, { wordWrap: { width: this.mobile ? 1280 : 775 } });
        this.message = puzzleLabel(scene, 0, this.mobile ? -246 : -202, '', this.mobile ? 31 : 22, { color: UI_GOLD, wordWrap: { width: this.mobile ? 1280 : 780 } }).setName('gears-status');
        stage.add([title, instructions, this.message]);
        if (this.exposed) this.drawLock();
        else this.drawDrive();
    }

    private drawDrive(): void {
        const { scene, stage } = this;
        const rack = scene.add.graphics();
        drawRack(rack);
        if (this.mobile) rack.setScale(1.15).setY(-38);
        this.pieces = scene.add.container();
        if (this.mobile) this.pieces.setScale(1.15).setY(-15);
        stage.add([rack, this.pieces]);
        stage.add(puzzleLabel(scene, this.mobile ? -565 : -494, 109, t('drive'), this.mobile ? 28 : 22));
        stage.add(puzzleLabel(scene, this.mobile ? 565 : 494, 109, t('lock'), this.mobile ? 28 : 22));
        const handle = scene.add.rectangle(this.mobile ? -565 : -497, 1, this.mobile ? 148 : 108, 198).setName('gears-handle')
            .setInteractive({ cursor: 'var(--cursor-action)' });
        handle.on('pointerdown', () => this.crank());
        stage.add(handle);
        this.crankButton = puzzleButton(stage, this.mobile ? -320 : -172, this.mobile ? 352 : 326, this.mobile ? 550 : 264, this.mobile ? 104 : 53, t('crank'), 24, 'gears-crank', () => this.crank());
        puzzleButton(stage, this.mobile ? 320 : 172, this.mobile ? 352 : 326, this.mobile ? 550 : 242, this.mobile ? 104 : 53, t('reset'), 24, 'gears-reset', () => {
            if (this.busy || this.press) return;
            this.placement = {};
            this.selected = null;
            this.message.setText('');
            this.drawPieces();
        });
        this.drawPieces();
    }

    private drawPieces(): void {
        this.pieces.removeAll(true);
        this.gears.clear();
        const { scene, pieces } = this;
        const axles = scene.add.graphics();
        const hits: GameObjects.Arc[] = [];
        const emptyHits: GameObjects.Arc[] = [];
        pieces.add(axles);
        for (const peg of GEARS_LEVEL.pegs) {
            const { id } = peg;
            const { x, y } = boardPoint(peg.x, peg.y);
            const blocked = GEARS_LEVEL.blocked.includes(id);
            const fixed = id === GEARS_LEVEL.driver.peg ? GEARS_LEVEL.driver.size : id === GEARS_LEVEL.lock.peg ? GEARS_LEVEL.lock.size : null;
            const size = fixed ?? this.placement[id];
            const selected = this.selected?.peg === id;
            if (selected || this.selected && !size && this.canMount(this.selected, id)) {
                axles.lineStyle(2, 0xffcb77, 0.9).strokeCircle(x, y, selected && size ? size * UNIT + 3 : 24);
            }
            drawAxle(axles, x, y, blocked ? 13 : this.mobile ? 17 : 11, blocked);
            if (size) {
                const gear = createGear(scene, size, size * UNIT).setPosition(x, y);
                this.gears.set(id, gear);
                pieces.add(gear);
            }
            const hit = scene.add.circle(x, y, Math.max(this.mobile ? 51 : 0, size ? size * UNIT * 0.79 : 29)).setName(`gears-peg-${id}`);
            if (!blocked && !fixed) {
                hit.setInteractive({ cursor: size ? 'var(--cursor-grab)' : 'var(--cursor-action)' });
                hit.on('pointerdown', (p: Input.Pointer) => {
                    if (this.busy || this.press || p.rightButtonDown()) return;
                    if (size) this.pick(p, { size, peg: id });
                    else if (this.selected) this.mount(this.selected, id);
                });
            }
            (size ? hits : emptyHits).push(hit);
        }
        pieces.add([...hits, ...emptyHits]);
        const used = Object.values(this.placement);
        GEARS_LEVEL.spares.forEach((size, pocket) => {
            const x = RACK_X[pocket];
            const radius = this.mobile ? TRAY_RADII[size] + 7 : TRAY_RADII[size];
            const empty = used.includes(size);
            if (empty) used.splice(used.indexOf(size), 1);
            axles.fillStyle(0x301f24).fillCircle(x, this.rackY, radius + 5);
            axles.lineStyle(2, this.selected?.pocket === pocket ? 0xffce81 : 0x9a6d4b).strokeCircle(x, this.rackY, radius + 5);
            const hit = scene.add.circle(x, this.rackY, Math.max(this.mobile ? 51 : 0, radius + 6)).setName(`gears-spare-${pocket}`);
            if (!empty) {
                pieces.add(createGear(scene, size, radius).setPosition(x, this.rackY));
                hit.setInteractive({ cursor: 'var(--cursor-grab)' });
                hit.on('pointerdown', (p: Input.Pointer) => this.pick(p, { size, pocket }));
            }
            pieces.add(hit);
        });
    }

    private local(p: Input.Pointer): { x: number; y: number } {
        return localPointer(this.mobile && !this.exposed ? this.pieces : this.root, p);
    }

    private pick(p: Input.Pointer, source: Source): void {
        if (this.busy || this.press || p.rightButtonDown()) return;
        this.press = { source, pointer: p.id, ...this.local(p) };
    }

    private onMove(p: Input.Pointer): void {
        const press = this.press;
        if (!press || p.id !== press.pointer || !p.isDown) return;
        const { x, y } = this.local(p);
        if (!press.ghost) {
            if (Math.hypot(x - press.x, y - press.y) < (this.mobile ? 22 : 11)) return;
            press.ghost = createGear(this.scene, press.source.size, press.source.size * UNIT).setAlpha(0.65);
            (this.mobile ? this.pieces : this.root).add(press.ghost);
        }
        press.ghost.setPosition(x, y);
    }

    private onUp(p: Input.Pointer): void {
        const press = this.press;
        if (!press || p.id !== press.pointer) return;
        this.press = null;
        const { source, ghost } = press;
        if (!ghost) {
            const selected = this.selected?.peg === source.peg && this.selected?.pocket === source.pocket;
            this.selected = selected ? null : source;
            this.drawPieces();
            return;
        }
        ghost.destroy();
        const { x, y } = this.local(p);
        const target = GEARS_LEVEL.pegs.find(peg => {
            const point = boardPoint(peg.x, peg.y);
            return Math.hypot(point.x - x, point.y - y) < (this.mobile ? 52 : 38);
        });
        if (target) this.mount(source, target.id);
        else if (source.peg && Math.abs(x) < 318 && Math.abs(y - this.rackY) < (this.mobile ? 60 : 47)) {
            this.placement = this.without(source);
            this.selected = null;
            this.message.setText('');
            this.drawPieces();
        }
    }

    private cancelPress(p: Input.Pointer): void {
        if (this.press?.pointer !== p.id) return;
        this.press.ghost?.destroy();
        this.press = null;
    }

    private without(source: Source): Record<string, GearSize> {
        const next = { ...this.placement };
        if (source.peg) delete next[source.peg];
        return next;
    }

    private canMount(source: Source, peg: string): boolean {
        return canPlace(GEARS_LEVEL, this.without(source), peg, source.size);
    }

    private mount(source: Source, peg: string): void {
        if (this.canMount(source, peg)) {
            this.placement = { ...this.without(source), [peg]: source.size };
            this.selected = null;
            this.message.setText('');
            this.services.sfx('sfx_click');
            this.services.progress();
        } else {
            this.message.setText(t('no_fit'));
            this.services.sfx('sfx_nope');
        }
        this.drawPieces();
    }

    private crank(): void {
        if (this.busy || this.press) return;
        this.busy = true;
        this.selected = null;
        this.message.setText('');
        this.drawPieces();
        this.crankButton.setState(false);
        const result = lockState(GEARS_LEVEL, this.placement);
        const train = spin(GEARS_LEVEL, this.placement);
        const motion = { elapsed: 0 };
        const gears = Array.from(train.kind === 'ok' ? train.dir : new Map([['D', 1]]), ([id, direction]) => {
            const size = this.placement[id] ?? GEARS_LEVEL.driver.size;
            return { piece: this.gears.get(id)!, turn: direction * Math.PI * 2 / size };
        });
        this.services.sfx('sfx_clock_tick');
        this.scene.tweens.add({
            targets: motion, elapsed: 1, duration: 1030, ease: 'Sine.easeInOut',
            onUpdate: () => {
                gears.forEach(({ piece, turn }) => {
                    piece.rotation = train.kind === 'jam' ? Math.sin(motion.elapsed * 24) * 0.1 : turn * motion.elapsed;
                });
            },
            onComplete: () => {
                if (result === 'open') this.revealLock();
                else {
                    this.busy = false;
                    this.crankButton.setState();
                    this.message.setText(t(result === 'wrong' ? 'wrong_way' : result));
                    if (result === 'jam') this.services.sfx('sfx_nope');
                }
            },
        });
    }

    private revealLock(): void {
        this.message.setText(t('drive_ready'));
        this.services.sfx('sfx_click');
        this.scene.tweens.add({
            targets: this.pieces, y: -27, alpha: 0, duration: 440, delay: 330, ease: 'Sine.easeIn',
            onComplete: () => {
                this.exposed = true;
                this.drawStage();
                this.stage.setAlpha(0.45);
                this.scene.tweens.add({ targets: this.stage, alpha: 1, duration: 250, onComplete: () => { this.busy = false; } });
            },
        });
    }

    private drawLock(): void {
        const { scene, stage } = this;
        const dialX = this.mobile ? -335 : DIAL_X;
        const dialY = this.mobile ? 25 : DIAL_Y;
        const dialScale = this.mobile ? 1.5 : 1;
        const base = scene.add.graphics({ x: dialX, y: dialY }).setScale(dialScale);
        drawDialBase(base);
        stage.add(base);
        this.bands.clear();
        RINGS.forEach(ring => {
            const band = scene.add.graphics({ x: dialX, y: dialY }).setScale(dialScale);
            drawRing(band, ring);
            band.rotation = RING_ANGLE * this.offsets[ring];
            stage.add(band);
            this.bands.set(ring, band);
            puzzleButton(stage, this.mobile ? 315 : 190, this.mobile ? -153 + 119 * ring : -108 + 68 * ring, this.mobile ? 515 : 205, this.mobile ? 103 : 51, t(`ring.${ring}`), 23, `gears-ring-${ring}`, () => this.rotate(ring));
        });
        const hit = scene.add.rectangle(dialX, dialY, RING_RADII[0] * 2 * dialScale, RING_RADII[0] * 2 * dialScale).setInteractive({ cursor: 'var(--cursor-action)' });
        hit.on('pointerdown', (p: Input.Pointer) => {
            const { x, y } = this.local(p);
            const radius = Math.hypot(x - dialX, y - dialY) / dialScale;
            const ring = RINGS.find(i => radius <= RING_RADII[i] && radius >= RING_RADII[i] - RING_WIDTH);
            if (ring !== undefined && !p.rightButtonDown()) this.rotate(ring);
        });
        this.bolt = scene.add.graphics({ x: this.mobile ? 315 : 190, y: this.mobile ? 216 : 145 }).setScale(this.mobile ? 1.3 : 1);
        const boltHit = scene.add.rectangle(this.mobile ? 315 : 190, this.mobile ? 216 : 145, this.mobile ? 350 : 248, this.mobile ? 100 : 76).setInteractive({ cursor: 'var(--cursor-action)' });
        boltHit.on('pointerdown', () => this.pullBolt());
        stage.add([hit, this.bolt, boltHit]);
        drawBolt(this.bolt, this.offsets);
        puzzleButton(stage, this.mobile ? -335 : -172, this.mobile ? 350 : 326, this.mobile ? 520 : 250, this.mobile ? 104 : 53, t('rings_reset'), 23, 'gears-rings-reset', () => {
            if (this.busy || this.released) return;
            this.offsets = INITIAL_RINGS;
            this.drawStage();
        });
        this.boltButton = puzzleButton(stage, this.mobile ? 315 : 172, this.mobile ? 350 : 326, this.mobile ? 515 : 264, this.mobile ? 104 : 53, t('bolt'), 24, 'gears-bolt', () => this.pullBolt());
        this.boltButton.setState(true, boltReleased(this.offsets));
    }

    private rotate(ring: Ring): void {
        if (this.busy || this.released) return;
        this.busy = true;
        this.message.setText('');
        const next = turnRing(this.offsets, ring);
        const turning = RINGS.filter(i => next[i] !== this.offsets[i]);
        this.offsets = next;
        this.services.sfx('sfx_click');
        this.scene.tweens.add({
            targets: turning.map(i => this.bands.get(i)!), rotation: `+=${RING_ANGLE}`, duration: 235, ease: 'Sine.easeOut',
            onComplete: () => {
                turning.forEach(i => { this.bands.get(i)!.rotation = next[i] * RING_ANGLE; });
                this.busy = false;
                drawBolt(this.bolt, next);
                const ready = boltReleased(next);
                this.boltButton.setState(true, ready);
                if (ready) this.message.setText(t('bolt_ready'));
            },
        });
    }

    private pullBolt(): void {
        if (this.busy || this.released) return;
        this.busy = true;
        const aligned = boltReleased(this.offsets);
        const slide = { distance: 0 };
        this.services.sfx(aligned ? 'sfx_solve' : 'sfx_nope');
        this.message.setText(t(aligned ? 'open' : 'bolt_stuck'));
        this.released = aligned;
        this.boltButton.setState(false);
        this.scene.tweens.add({
            targets: slide, distance: aligned ? 58 : 10, duration: aligned ? 460 : 125, yoyo: !aligned, ease: 'Sine.easeInOut',
            onUpdate: () => drawBolt(this.bolt, this.offsets, slide.distance, !aligned),
            onComplete: () => {
                if (aligned) this.scene.time.delayedCall(590, () => this.solve());
                else {
                    this.busy = false;
                    this.boltButton.setState();
                }
            },
        });
    }
}
