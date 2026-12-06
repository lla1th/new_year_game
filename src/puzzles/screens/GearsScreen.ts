import type { GameObjects, Input } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { GEARS_LEVEL, canPlace, lockState, spin, type GearSize, type Placement } from '../logic/gears';

const U = 80;                          // px на условную единицу
const OX = -6 * U, OY = -3 * U - 60;   // клетка (0,0) сетки штырьков
const TRAY_Y = 300;
const TRAY_R = 30;
const COLORS: Record<GearSize, number> = { 1: 0x8ecae6, 2: 0xffb703, 3: 0xe76f51 };
const DRIVER_COLOR = 0x6a994e, LOCK_COLOR = 0xb5838d;

const pegXY = (id: string) => { const p = GEARS_LEVEL.pegs.find(q => q.id === id)!; return { x: OX + p.x * U, y: OY + p.y * U }; };

/** P-GEARS: расставить запасные шестерёнки от ведущей к замку шкафчика (спека §4.2). */
export class GearsScreen extends OverlayScreen {
    private placement: Record<string, GearSize> = {};
    private container: GameObjects.Container;
    private layer: GameObjects.Container;
    private solvedOnce = false;
    private drag: { size: GearSize; ghost: GameObjects.Container; from: 'tray' | string } | null = null;
    private message: GameObjects.Text;
    private spinning = false;

    isSolved(): boolean { return this.solvedOnce; }

    create(container: GameObjects.Container): void {
        this.container = container;
        const s = this.scene;
        this.layer = s.add.container();
        container.add(this.layer);
        this.message = s.add.text(0, -360, '', { fontFamily: 'sans-serif', fontSize: '34px', color: '#fff3c4', align: 'center', wordWrap: { width: 1000 } }).setOrigin(0.5);
        container.add(this.message);
        const crank = s.add.text(-340, 380, '⟳ ' + this.t('chapel.gears.crank'), { fontFamily: 'sans-serif', fontSize: '40px', color: '#ffffff', backgroundColor: '#2d6a4f', padding: { x: 28, y: 14 } })
            .setOrigin(0.5).setInteractive({ cursor: 'var(--cursor-action)' }).setName('gears-crank');
        crank.on('pointerdown', () => { void this.crank(); });
        const reset = s.add.text(340, 380, '↺ ' + this.t('chapel.gears.reset'), { fontFamily: 'sans-serif', fontSize: '40px', color: '#ffffff', backgroundColor: '#2d3a7a', padding: { x: 28, y: 14 } })
            .setOrigin(0.5).setInteractive({ cursor: 'var(--cursor-action)' }).setName('gears-reset');
        reset.on('pointerdown', () => { if (!this.solvedOnce && !this.spinning) { this.placement = {}; this.say(''); this.redraw(); } });
        container.add([crank, reset]);
        s.input.on('pointermove', this.onMove, this);
        s.input.on('pointerup', this.onUp, this);
        this.say(this.t('chapel.gears.intro'));
        this.redraw();
    }

    onClosed(): void {
        const i = this.scene.input;
        i.off('pointermove', this.onMove, this);
        i.off('pointerup', this.onUp, this);
        this.drag = null;
    }

    private t(key: string): string { return getGameData()?.texts.t(key) ?? key; }
    private say(text: string): void { this.message?.setText(text); }

    private local(p: Input.Pointer): { x: number; y: number } { return { x: p.worldX - this.container.x, y: p.worldY - this.container.y }; }

    /** Свободные запасные: размеры, которых ещё нет на поле. */
    private trayList(): GearSize[] {
        const left = [...GEARS_LEVEL.spares];
        for (const s of Object.values(this.placement)) left.splice(left.indexOf(s), 1);
        return left;
    }

    private trayX(i: number, n: number): number { return (i - (n - 1) / 2) * 140; }

    private gearShape(size: GearSize, r: number, color: number, alpha = 1): GameObjects.Container {
        const g = this.scene.add.graphics();
        g.fillStyle(color, alpha).fillCircle(0, 0, r);
        g.lineStyle(6, 0x222222, 1).strokeCircle(0, 0, r);
        const teeth = 6 + size * 2;
        for (let i = 0; i < teeth; i++) {
            const a = (i / teeth) * Math.PI * 2;
            g.lineStyle(8, 0x222222, 1).lineBetween(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08);
        }
        g.fillStyle(0x222222, 1).fillCircle(0, 0, Math.max(6, r * 0.12));
        // метка «верха» — чтобы вращение читалось не только по зубцам
        g.fillStyle(0xffffff, 0.9).fillCircle(0, -r * 0.55, Math.max(4, r * 0.08));
        const c = this.scene.add.container(0, 0, [g]);
        return c;
    }

    private gears = new Map<string, GameObjects.Container>();

    private redraw(): void {
        this.layer.removeAll(true);
        this.gears.clear();
        const s = this.scene;
        for (const p of GEARS_LEVEL.pegs) {
            const { x, y } = pegXY(p.id);
            const blocked = GEARS_LEVEL.blocked.includes(p.id);
            const peg = s.add.circle(x, y, blocked ? 18 : 10, blocked ? 0x3b3b3b : 0xd4a537).setStrokeStyle(blocked ? 5 : 2, blocked ? 0xaa3333 : 0x111111);
            this.layer.add(peg);
            if (blocked) this.layer.add(s.add.text(x, y, '✕', { fontFamily: 'sans-serif', fontSize: '28px', color: '#ff7777' }).setOrigin(0.5));
        }
        const addFixed = (peg: string, size: GearSize, color: number, label: string) => {
            const { x, y } = pegXY(peg);
            const c = this.gearShape(size, size * U, color).setPosition(x, y);
            this.gears.set(peg, c);
            this.layer.add(c);
            this.layer.add(s.add.text(x, y + 6, label, { fontFamily: 'sans-serif', fontSize: '30px', color: '#111111' }).setOrigin(0.5));
        };
        addFixed(GEARS_LEVEL.driver.peg, GEARS_LEVEL.driver.size, DRIVER_COLOR, '✋');
        addFixed(GEARS_LEVEL.lock.peg, GEARS_LEVEL.lock.size, LOCK_COLOR, '🔒↻');
        for (const [peg, size] of Object.entries(this.placement)) {
            const { x, y } = pegXY(peg);
            const c = this.gearShape(size, size * U, COLORS[size], 0.92).setPosition(x, y);
            this.gears.set(peg, c);
            this.layer.add(c);
            const hit = s.add.circle(x, y, size * U * 0.7, 0xffffff, 0.001).setInteractive({ cursor: 'var(--cursor-grab)' });
            hit.on('pointerdown', (p: Input.Pointer) => this.pickPlaced(peg, p));
            this.layer.add(hit);
        }
        const tray = this.trayList();
        tray.forEach((size, i) => {
            const c = this.gearShape(size, TRAY_R + size * 8, COLORS[size]).setPosition(this.trayX(i, tray.length), TRAY_Y);
            const hit = s.add.circle(c.x, c.y, TRAY_R + size * 8 + 10, 0xffffff, 0.001).setInteractive({ cursor: 'var(--cursor-grab)' });
            hit.on('pointerdown', (p: Input.Pointer) => this.pickTray(size, p));
            this.layer.add([c, hit]);
        });
    }

    private startDrag(size: GearSize, from: 'tray' | string, p: Input.Pointer): void {
        if (this.solvedOnce || this.spinning) return;
        const ghost = this.gearShape(size, size * U, COLORS[size], 0.7);
        const l = this.local(p);
        ghost.setPosition(l.x, l.y);
        this.container.add(ghost);
        this.drag = { size, ghost, from };
    }

    private pickTray(size: GearSize, p: Input.Pointer): void { this.startDrag(size, 'tray', p); }

    private pickPlaced(peg: string, p: Input.Pointer): void {
        const size = this.placement[peg];
        if (!size) return;
        delete this.placement[peg];
        this.redraw();
        this.startDrag(size, peg, p);
    }

    private onMove(p: Input.Pointer): void {
        if (!this.drag) return;
        const l = this.local(p);
        this.drag.ghost.setPosition(l.x, l.y);
    }

    private onUp(p: Input.Pointer): void {
        const d = this.drag;
        if (!d) return;
        this.drag = null;
        const l = this.local(p);
        d.ghost.destroy();
        let best: string | null = null, bestD = 70;
        for (const peg of GEARS_LEVEL.pegs) {
            const q = pegXY(peg.id);
            const dist = Math.hypot(q.x - l.x, q.y - l.y);
            if (dist < bestD) { bestD = dist; best = peg.id; }
        }
        const placement: Placement = this.placement;
        if (best && canPlace(GEARS_LEVEL, placement, best, d.size)) {
            this.placement[best] = d.size;
            this.services.sfx('sfx_click');
            this.services.progress();
        } else if (best) {
            this.services.sfx('sfx_nope');   // не встаёт: перекрывает соседей / гнездо украдено — шестерёнка вернётся в лоток
        }
        this.say('');
        this.redraw();
    }

    /** «Крутить ручку»: показать вращение по spin(), затем исход по lockState. */
    private async crank(): Promise<void> {
        if (this.solvedOnce || this.spinning || this.drag) return;
        this.spinning = true;
        const state = lockState(GEARS_LEVEL, this.placement);
        const r = spin(GEARS_LEVEL, this.placement);
        const moves: Promise<void>[] = [];
        if (r.kind === 'ok') {
            for (const [peg, dir] of r.dir) {
                const c = this.gears.get(peg);
                const size = peg === GEARS_LEVEL.driver.peg ? GEARS_LEVEL.driver.size : peg === GEARS_LEVEL.lock.peg ? GEARS_LEVEL.lock.size : this.placement[peg];
                if (!c || !size) continue;
                moves.push(new Promise(res => this.scene.tweens.add({ targets: c, rotation: dir * Math.PI / size, duration: 1200, ease: 'Sine.easeInOut', onComplete: () => res() })));
            }
        } else {
            const c = this.gears.get(GEARS_LEVEL.driver.peg);
            if (c) moves.push(new Promise(res => this.scene.tweens.add({ targets: c, x: c.x + 8, duration: 60, yoyo: true, repeat: 5, onComplete: () => res() })));
        }
        await Promise.all(moves);
        this.spinning = false;
        if (!this.scene.sys.isActive()) return;
        if (state === 'jam') {
            this.services.sfx('sfx_nope');
            this.say(this.t('chapel.gears.jam'));
        } else if (state === 'wrong') {
            this.services.sfx('sfx_click');
            this.say(this.t('chapel.gears.wrong_way'));
            void this.services.say('spitz', 'chapel.gears.wrong_way');
        } else if (state === 'still') {
            this.say(this.t('chapel.gears.still'));
        } else {
            this.solvedOnce = true;
            this.services.sfx('sfx_solve');
            this.say(this.t('chapel.gears.open'));
            this.scene.time.delayedCall(900, () => this.solve());
        }
        this.redraw();
    }
}
