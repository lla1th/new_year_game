import type { GameObjects, Scene } from 'phaser';
import { ensureTexture, isPlaceholder } from '../assets/placeholder';
import type { CharacterView } from './CharacterView';
import { advancePhase, idlePose, pickRig, walkPose, type RigDir } from './pose';
import { solveRig, type RigDef } from './rig';

const STRIDE_PX = 180;
const BACK_TINT = 0xbfbfbf;            // дальняя конечность на 25% темнее
const BLINK_MIN_MS = 3000;
const BLINK_SPREAD_MS = 2000;
const BLINK_MS = 150;
const TALK_HZ = 8;

/** Все текстуры рига (детали и головы). */
export function rigTextures(rig: RigDef): string[] {
    return [...rig.parts.map(p => p.texture), ...Object.values(rig.heads ?? {})];
}

/** Кукла из деталей: прямая кинематика по позе ходьбы/покоя, моргание, рот во время реплик. */
export class PuppetView implements CharacterView {
    private readonly root: GameObjects.Container;
    private images = new Map<string, GameObjects.Image>();
    private dir: RigDir = 'side';
    private flip = false;
    private speed = 0;
    private phase = 0;
    private time = 0;
    private talking = false;
    private pose: 'idle' | 'use' | 'hihik' = 'idle';
    private nextBlink = BLINK_MIN_MS;
    private blinkUntil = 0;
    private frozen = false;
    private placed = false;   // детали хотя бы раз расставлены (замёрзший стоит в позе покоя)
    private tint: number | null = null;

    constructor (private readonly scene: Scene, private readonly rigs: Partial<Record<RigDir, RigDef>>, label: string)
    {
        this.root = scene.add.container(0, 0);
        for (const rig of Object.values(rigs)) {
            for (const p of rig?.parts ?? []) ensureTexture(scene, p.texture, p.w ?? 40, p.h ?? 80, `${label} ${p.id}`);
            for (const h of Object.values(rig?.heads ?? {})) ensureTexture(scene, h, 110, 110, `${label} head`);
        }
        this.build();
    }

    /** True, если для профиля есть все настоящие картинки (иначе сцена оставляет прежний спрайт). */
    static hasArt (rig: RigDef | undefined, scene: Scene): boolean
    {
        return !!rig && rigTextures(rig).every(k => scene.textures.exists(k) && !isPlaceholder(k));
    }

    private get rig (): RigDef | undefined { return this.rigs[this.dir] ?? this.rigs.side; }

    private applyScale (): void
    {
        const s = this.rig?.scale ?? 1;
        this.root.setScale(this.flip ? -s : s, s);
    }

    private build (): void
    {
        this.root.removeAll(true);
        this.images.clear();
        this.placed = false;
        for (const p of this.rig?.parts ?? []) {
            const img = this.scene.add.image(0, 0, p.texture).setOrigin(p.pivotX, p.pivotY);
            if (p.back) img.setTint(BACK_TINT);
            this.root.add(img);
            this.images.set(p.id, img);
        }
        this.applyScale();
        if (this.tint !== null) this.setTintAll(this.tint);
    }

    setPosition (x: number, y: number): void { this.root.setPosition(x, y); }
    setDepth (d: number): void { this.root.setDepth(d); }
    setVisible (v: boolean): void { this.root.setVisible(v); }
    setTalking (on: boolean): void { this.talking = on; }
    /** Зеркало без смены куклы (жители и шпиц смотрят влево). */
    setFlip (flip: boolean): void { if (this.flip !== flip) { this.flip = flip; this.applyScale(); } }
    /** Замёрзший: стоит неподвижно (дыхание, моргание и рот не меняются). */
    setFrozen (on: boolean): void { this.frozen = on; }
    /** Оттенок всех деталей (иней); null — свои цвета (дальние конечности снова темнее). */
    setTintAll (color: number | null): void
    {
        this.tint = color;
        for (const p of this.rig?.parts ?? []) {
            const img = this.images.get(p.id);
            if (!img) continue;
            if (color !== null) img.setTint(color);
            else if (p.back) img.setTint(BACK_TINT);
            else img.clearTint();
        }
    }
    setPose (p: 'idle' | 'use' | 'hihik'): void { this.pose = p; }
    setMoving (speedPx: number): void { this.speed = speedPx; if (speedPx === 0) this.phase = 0; }

    setFacing (dx: number, dy: number): void
    {
        if (dx === 0 && dy === 0) return;
        const r = pickRig(dx, dy);
        const dir = this.rigs[r.dir] ? r.dir : 'side';
        if (dir !== this.dir) { this.dir = dir; this.build(); }
        this.flip = r.flip;
        this.applyScale();
    }

    update (dtMs: number): void
    {
        const rig = this.rig;
        if (!rig || (this.frozen && this.placed)) return;
        this.placed = true;
        this.time += dtMs;
        if (this.speed > 0) this.phase = advancePhase(this.phase, this.speed, dtMs, STRIDE_PX);
        const angles = this.speed > 0 ? walkPose(this.phase) : idlePose(this.time);
        if (this.pose === 'use') angles.armF = -70;
        for (const pl of solveRig(rig, angles)) {
            const img = this.images.get(pl.id);
            if (!img) continue;
            img.setPosition(pl.x, pl.y).setAngle(pl.angle);
            this.root.bringToTop(img);   // solveRig returns parts sorted by z
        }
        this.updateHead(rig);
    }

    private updateHead (rig: RigDef): void
    {
        const head = this.images.get('head');
        const base = rig.parts.find(p => p.id === 'head')?.texture;
        if (!head || !base) return;
        if (this.time >= this.nextBlink) {
            this.blinkUntil = this.time + BLINK_MS;
            this.nextBlink = this.time + BLINK_MIN_MS + Math.random() * BLINK_SPREAD_MS;
        }
        let key = base;
        if (this.pose === 'hihik' && rig.heads?.hihik) key = rig.heads.hihik;
        else if (this.talking && rig.heads?.talk && Math.floor(this.time * TALK_HZ * 2 / 1000) % 2 === 1) key = rig.heads.talk;
        else if (this.time < this.blinkUntil && rig.heads?.blink) key = rig.heads.blink;
        if (head.texture.key !== key) head.setTexture(key);
    }

    destroy (): void { this.root.destroy(true); }
}
