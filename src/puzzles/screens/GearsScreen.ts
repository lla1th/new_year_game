import type { GameObjects, Input } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { boltReleased, canPlace, GEARS_LEVEL, INITIAL_RINGS, lockState, spin, turnRing,
    type GearSize, type Placement, type Ring, type RingOffsets } from '../logic/gears';
import { GEAR_ART, createGear, drawAxle, drawBolt, drawDialBase, drawRing, RING_ANGLE, RING_RADII, RING_WIDTH } from './cabinetMechanism';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { INK, statusPill } from './fullScene';
import { localPointer } from './mobileLayout';

/** Привод и замок стоят в глазницах совы: 29,35 % и 70,6 % ширины, 37,75 % высоты картинки. */
const UNIT = 66;
const AXLE = { x: 960, y: 408 };
/** Запасные шестерёнки — в двух кормушках под клювом. */
const RACK_Y = 923;
const RACK_X = [495, 770, 1160, 1435];
const TRAY_RADII = { 1: 44, 2: 52, 3: 60 };
const DIAL = { x: 960, y: 452, scale: 1.12 };
const BOLT = { x: 1355, y: 408, scale: 1.12 };
const RINGS: readonly Ring[] = [0, 1, 2];
const t = (id: string) => getGameData()?.texts.t(`chapel.gears.${id}`) ?? id;

type Source = { size: GearSize; peg?: string; pocket?: number };
type Press = { source: Source; pointer: number; x: number; y: number; ghost?: GameObjects.Container };
type Button = ReturnType<typeof puzzleButton>;

const boardPoint = (x: number, y: number) => ({ x: AXLE.x + x * UNIT, y: AXLE.y + y * UNIT });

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
    private status!: ReturnType<typeof statusPill>;
    private crankButton!: Button;
    private gears = new Map<string, GameObjects.Container>();
    private bands = new Map<Ring, GameObjects.Graphics>();
    private bolt!: GameObjects.Graphics;
    private boltButton!: Button;

    readonly fullscreen = true;
    readonly bg = 'pz_gears_bg';
    readonly art = Object.values(GEAR_ART);
    isSolved(): boolean { return this.released; }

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
        stage.add(puzzleLabel(scene, 950, 84, t('title'), 52, { ...INK, fontStyle: 'bold' }));
        // Кольца занимают место под полкой, поэтому на втором шаге строка стоит ниже кнопок.
        this.status = this.exposed ? statusPill(stage, 960, 1016, 1760, 32, 'gears-status') : statusPill(stage, 960, 786, 1120, 32, 'gears-status');
        this.say('');
        if (this.exposed) this.drawLock();
        else this.drawDrive();
    }

    /** Пустая строка — правило загадки. */
    private say(text: string): void {
        this.status.set(text || t(this.exposed ? 'rings_rule' : 'intro').replace('\n', ' '));
    }

    private drawDrive(): void {
        const { scene, stage } = this;
        this.pieces = scene.add.container();
        // Даже при перетаскивании шестерёнки остаются под плашкой подсказки.
        stage.addAt(this.pieces, 0);
        const handle = scene.add.rectangle(250, 610, 300, 320).setName('gears-handle').setInteractive({ cursor: 'var(--cursor-action)' });
        handle.on('pointerdown', () => this.crank());
        stage.add(handle);
        this.crankButton = puzzleButton(stage, 1715, 842, 330, 118, t('crank'), 32, 'gears-crank', () => this.crank());
        puzzleButton(stage, 205, 842, 330, 118, t('reset'), 32, 'gears-reset', () => {
            if (this.busy || this.press) return;
            this.placement = {};
            this.selected = null;
            this.say('');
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
                axles.lineStyle(2, 0xffcb77, 0.9).strokeCircle(x, y, selected && size ? size * UNIT + 3 : 34);
            }
            drawAxle(axles, x, y, blocked ? 20 : 19, blocked);
            if (size) {
                const gear = createGear(scene, size, size * UNIT).setPosition(x, y);
                this.gears.set(id, gear);
                pieces.add(gear);
            }
            const hit = scene.add.circle(x, y, Math.max(56, size ? size * UNIT * 0.79 : 0)).setName(`gears-peg-${id}`);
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
            const radius = TRAY_RADII[size];
            const empty = used.includes(size);
            if (empty) used.splice(used.indexOf(size), 1);
            axles.fillStyle(0x3a2119, .28).fillCircle(x, RACK_Y, radius + 4);
            if (this.selected?.pocket === pocket) axles.lineStyle(7, 0xffb52e).strokeCircle(x, RACK_Y, radius + 7);
            const hit = scene.add.circle(x, RACK_Y, 68).setName(`gears-spare-${pocket}`);
            if (!empty) {
                pieces.add(createGear(scene, size, radius).setPosition(x, RACK_Y));
                hit.setInteractive({ cursor: 'var(--cursor-grab)' });
                hit.on('pointerdown', (p: Input.Pointer) => this.pick(p, { size, pocket }));
            }
            pieces.add(hit);
        });
    }

    private local(p: Input.Pointer): { x: number; y: number } {
        return localPointer(this.root, p);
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
            if (Math.hypot(x - press.x, y - press.y) < (this.mobile ? 26 : 12)) return;
            press.ghost = createGear(this.scene, press.source.size, press.source.size * UNIT).setAlpha(0.65);
            this.pieces.add(press.ghost);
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
            return Math.hypot(point.x - x, point.y - y) < 60;
        });
        if (target) this.mount(source, target.id);
        else if (source.peg && y > RACK_Y - 90) {
            this.placement = this.without(source);
            this.selected = null;
            this.say('');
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
            this.say('');
            this.services.sfx('sfx_click');
            this.services.progress();
        } else {
            this.say(t('no_fit'));
            this.services.sfx('sfx_nope');
        }
        this.drawPieces();
    }

    private crank(): void {
        if (this.busy || this.press) return;
        this.busy = true;
        this.selected = null;
        this.say('');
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
        if (result === 'still') {
            const last = gears.at(-1)?.piece;
            if (last) {
                const ring = this.scene.add.circle(last.x, last.y, 64).setStrokeStyle(6, 0xffc258);
                last.parentContainer?.add(ring);
                this.scene.tweens.add({ targets: ring, alpha: 0, scale: 1.4, duration: 650, onComplete: () => ring.destroy() });
            }
        }
        this.scene.tweens.add({
            targets: motion, elapsed: 1, duration: result === 'jam' ? 350 : 1030, ease: 'Sine.easeInOut',
            onUpdate: () => {
                gears.forEach(({ piece, turn }) => {
                    piece.rotation = train.kind === 'jam' ? -Math.sin(motion.elapsed * Math.PI * 2) * 0.16 : turn * motion.elapsed;
                });
            },
            onComplete: () => {
                if (result === 'open') this.revealLock();
                else {
                    this.busy = false;
                    this.crankButton.setState();
                    this.say(t(result === 'wrong' ? 'wrong_way' : result));
                    if (result === 'jam') this.services.sfx('sfx_nope');
                }
            },
        });
    }

    private revealLock(): void {
        this.say(t('drive_ready'));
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
        const base = scene.add.graphics({ x: DIAL.x, y: DIAL.y }).setScale(DIAL.scale);
        drawDialBase(base);
        stage.add(base);
        this.bands.clear();
        RINGS.forEach(ring => {
            const band = scene.add.graphics({ x: DIAL.x, y: DIAL.y }).setScale(DIAL.scale);
            drawRing(band, ring);
            band.rotation = RING_ANGLE * this.offsets[ring];
            stage.add(band);
            this.bands.set(ring, band);
            puzzleButton(stage, 620 + 340 * ring, 736, 322, 118, t(`ring.${ring}`), 34, `gears-ring-${ring}`, () => this.rotate(ring));
        });
        const hit = scene.add.circle(DIAL.x, DIAL.y, RING_RADII[0] * DIAL.scale).setInteractive({ cursor: 'var(--cursor-action)' });
        hit.on('pointerdown', (p: Input.Pointer) => {
            const { x, y } = this.local(p);
            const radius = Math.hypot(x - DIAL.x, y - DIAL.y) / DIAL.scale;
            const ring = RINGS.find(i => radius <= RING_RADII[i] && radius >= RING_RADII[i] - RING_WIDTH);
            if (ring !== undefined && !p.rightButtonDown()) this.rotate(ring);
        });
        this.bolt = scene.add.graphics({ x: BOLT.x, y: BOLT.y }).setScale(BOLT.scale);
        const boltHit = scene.add.rectangle(BOLT.x, BOLT.y, 290, 120).setInteractive({ cursor: 'var(--cursor-action)' });
        // Привод остаётся на месте: в левой глазнице та же шестерёнка.
        stage.add(createGear(scene, GEARS_LEVEL.driver.size, GEARS_LEVEL.driver.size * UNIT).setPosition(boardPoint(-6, 0).x, AXLE.y));
        boltHit.on('pointerdown', () => this.pullBolt());
        stage.add([hit, this.bolt, boltHit]);
        drawBolt(this.bolt, this.offsets);
        puzzleButton(stage, 633, RACK_Y, 440, 118, t('rings_reset'), 34, 'gears-rings-reset', () => {
            if (this.busy || this.released) return;
            this.offsets = INITIAL_RINGS;
            this.drawStage();
        });
        this.boltButton = puzzleButton(stage, 1296, RACK_Y, 440, 118, t('bolt'), 34, 'gears-bolt', () => this.pullBolt());
        this.boltButton.setState(true, boltReleased(this.offsets));
    }

    private rotate(ring: Ring): void {
        if (this.busy || this.released) return;
        this.busy = true;
        this.say('');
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
                if (ready) this.say(t('bolt_ready'));
            },
        });
    }

    private pullBolt(): void {
        if (this.busy || this.released) return;
        this.busy = true;
        const aligned = boltReleased(this.offsets);
        const slide = { distance: 0 };
        this.services.sfx(aligned ? 'sfx_solve' : 'sfx_nope');
        this.say(t(aligned ? 'open' : 'bolt_stuck'));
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
