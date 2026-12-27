import type { GameObjects, Input } from 'phaser';
import { isPlaceholder } from '../../game/assets/placeholder';
import { getGameData } from '../../game/data/gameData';
import { isTouchDevice } from '../../ui/fullscreen';
import { UI_INK } from '../../ui/canvasTheme';
import { MIN_TOUCH_CSS, stageRect } from '../../ui/stage';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { MOBILE_PUZZLE } from './mobileLayout';
import {
    GALLERY_COURSE_IDS, GALLERY_COURSES, GALLERY_POINTS, GALLERY_WIDTH, GALLERY_HEIGHT, GalleryRun,
    galleryPosition, galleryTargetActive, galleryTargetAt, gallerySignRadius, galleryWave,
    type GalleryCourseId, type GalleryTarget, type GalleryTargetKind, type GalleryWave,
} from '../logic/gallery';

const WIDTH = GALLERY_WIDTH, HEIGHT = GALLERY_HEIGHT;
const LEFT = -WIDTH / 2, TOP = -162;
const MOBILE_STAGE_SCALE = 1.18;
const GOLD = '#ffe088', CREAM = '#fff2d6';
export const GALLERY_CABINET = 'bg_gallery_cabinet';
const STAGE = 'bg_gallery_stage';
const POSTERS = 'pz_gallery_posters';
const GALLERY_ART = [POSTERS, STAGE,
    ...(['flake', 'bell', 'star', 'spitz'] as const).map(kind => `gallery_target_${kind}`)];
const COLORS: Record<GalleryTargetKind, number> = { flake: 0x9fe5ef, bell: 0xf4825b, star: 0xffd268, spitz: 0xac91ca };
const t = (key: string) => getGameData()?.texts.t(`gallery.${key}`) ?? key;

export class GalleryScreen extends OverlayScreen {
    override readonly desktopPanelScale = 1.1;
    readonly bg = GALLERY_CABINET;
    readonly art = GALLERY_ART;
    private content: GameObjects.Container;
    private targetLayer: GameObjects.Container;
    private readonly signs = new Map<GalleryTarget, GameObjects.Image | GameObjects.Graphics>();
    private effects: GameObjects.Graphics;
    private hud: GameObjects.Text;
    private status: GameObjects.Text;
    private ammo: GameObjects.Text;
    private timeBar: GameObjects.Rectangle;
    private feedback: GameObjects.Text;
    private course: GalleryCourseId = 'lanterns';
    private touch = false;
    private run: GalleryRun | null = null;
    private wave: GalleryWave;
    private remaining: Set<GalleryTarget>;
    private elapsed = 0;
    private interlude = 0;
    private feedbackUntil = 0;
    private impact: { x: number; y: number; at: number; color: number } | null = null;

    constructor(private readonly arcade = false) { super(); }

    create(container: GameObjects.Container): void {
        this.touch = isTouchDevice();
        this.content = this.scene.add.container();
        container.add(this.content);
        this.run = null;
        this.menu();
        const update = (_time: number, delta: number) => this.update(delta);
        const reload = (event: KeyboardEvent) => { if (!event.repeat) this.reload(); };
        this.scene.events.on('update', update);
        this.scene.input.keyboard?.on('keydown-R', reload);
        this.scene.events.once('shutdown', () => {
            this.scene.events.off('update', update);
            this.scene.input.keyboard?.off('keydown-R', reload);
            this.run = null;
        });
    }

    private label(x: number, y: number, text: string, size: number, color = CREAM) {
        const label = puzzleLabel(this.scene, x, y, text, this.touch ? Math.max(30, size) : size, { color, ...(this.touch ? { wordWrap: { width: 1310 } } : {}) });
        this.content.add(label);
        return label;
    }

    private hasArt(key: string): boolean {
        return this.scene.textures.exists(key) && !isPlaceholder(key);
    }

    private button(x: number, y: number, width: number, label: string, action: () => void, name: string, size = 30) {
        const height = this.touch ? Math.min(140, Math.max(108, Math.ceil(MIN_TOUCH_CSS / (stageRect.scale * MOBILE_PUZZLE.scale)))) : 66;
        puzzleButton(this.content, x, y, width, height, label, size, name, action);
    }

    private get touchRadius(): number { return this.touch ? MIN_TOUCH_CSS / (2 * stageRect.scale * MOBILE_PUZZLE.scale * MOBILE_STAGE_SCALE) : 0; }

    private frame(subtitle?: string): void {
        this.content.removeAll(true);
        if (!this.hasArt(GALLERY_CABINET)) {
            const panel = this.scene.add.rectangle(0, 0, 1188, 788, 0x30191d).setStrokeStyle(4, 0xc89852);
            this.content.add(panel);
        }
        const titleY = this.touch ? -365 : -229;
        this.label(0, titleY, t('title'), 49, GOLD).setFontStyle('bold').setShadow(0, 3, '#24151b', 4);
        if (subtitle) this.label(0, titleY + 55, subtitle, 32);
    }

    private menu(): void {
        this.frame();
        const touch = this.touch;
        const height = touch ? 470 : 360, pitch = touch ? 400 : 304, top = touch ? -300 : -180;
        GALLERY_COURSE_IDS.forEach((id, index) => {
            const x = (index - 1) * pitch;
            const poster = this.scene.add.image(x, top + height / 2, POSTERS, index).setName(`gallery-course-${id}`)
                .setInteractive({ cursor: 'var(--cursor-action)' });
            const scale = height / poster.height;
            poster.setScale(scale).on('pointerdown', () => this.start(id));
            poster.on('pointerover', () => poster.setScale(scale * 1.03)).on('pointerout', () => poster.setScale(scale));
            this.content.add(poster);
            // Название — на чистой бумаге внизу афиши.
            const ink = { color: UI_INK, strokeThickness: 0, wordWrap: { width: height * .4 } };
            this.content.add([
                puzzleLabel(this.scene, x, top + height * .805, t(`course.${id}`), touch ? 30 : 20, { ...ink, fontStyle: 'bold' }),
            ]);
            this.label(x, top + height + 30, t(`motion.${id}`), touch ? 36 : 28, GOLD);
        });
        const row = touch ? 320 : 298;
        const kinds = ['flake', 'bell', 'star', 'spitz'] as const;
        kinds.forEach((kind, index) => {
            const x = touch ? -560 + index * 235 : -420 + index * 175;
            const points = GALLERY_POINTS[kind];
            this.content.add(this.sign(kind).setPosition(x, row));
            this.label(x + (touch ? 112 : 87), row, points > 0 ? `+${points}` : `−${-points}`,
                touch ? 36 : 28, points > 0 ? CREAM : '#ff9988');
        });
        this.button(touch ? 480 : 358, row, touch ? 300 : 210, t('rules'), () => this.rules(), 'gallery-rules');
    }

    private rules(): void {
        this.frame(t('rules'));
        const touch = this.touch;
        const y = touch ? -220 : -105;
        const gap = touch ? 62 : 46;
        this.label(0, y, t(touch ? 'controlsTouch' : 'controls'), 26);
        this.label(0, y + gap, t('instructions'), 26);
        this.label(0, y + gap * 2, t('bonusRule'), 26, GOLD);
        const columns = touch ? [-420, -65, 200, 465] : [-310, -60, 150, 365];
        const header = touch ? 20 : 80;
        ['ammo', 'spitzRecord', 'best'].forEach((key, i) => this.label(columns[i + 1], header, t(key), 23, GOLD));
        GALLERY_COURSE_IDS.forEach((id, i) => {
            const { capacity, record } = GALLERY_COURSES[id];
            const best = this.services.state.galleryScores[id];
            [t(`course.${id}`), capacity, record, best ?? '—'].forEach((value, j) =>
                this.label(columns[j], header + (i + 1) * (touch ? 55 : 40), String(value), 22));
        });
        this.button(0, touch ? 315 : 293, 380, t('courses'), () => this.menu(), 'gallery-courses');
    }

    private start(id: GalleryCourseId): void {
        this.course = id;
        this.run = new GalleryRun(id);
        this.services.sfx('sfx_gallery_wave');
        this.frame();
        const playfield = this.touch ? this.scene.add.container(0, -45).setScale(MOBILE_STAGE_SCALE) : this.content;
        if (this.touch) this.content.add(playfield);

        const stage = this.scene.add.rectangle(0, TOP + HEIGHT / 2, WIDTH, HEIGHT, 0x132334)
            .setStrokeStyle(5, 0xa47449).setInteractive({ cursor: 'var(--cursor-aim)' }).setName('gallery-stage');
        stage.on('pointerdown', (pointer: Input.Pointer, x: number, y: number) => {
            if (!pointer.rightButtonDown()) this.shoot(x, y);
        });
        playfield.add(stage);
        if (this.hasArt(STAGE)) {
            const stage = this.scene.add.image(0, TOP + HEIGHT / 2, STAGE);
            playfield.add(stage.setScale(Math.min((WIDTH - 4) / stage.width, (HEIGHT - 4) / stage.height)));
        } else {
            const rails = this.scene.add.graphics();
            for (const y of [66, 171, 276]) {
                rails.fillStyle(0x243b4b, 0.6).fillRect(LEFT + 4, TOP + y - 32, WIDTH - 8, 64);
                rails.lineStyle(2, 0x506273, 0.45).lineBetween(LEFT + 8, TOP + y + 27, -LEFT - 8, TOP + y + 27);
            }
            playfield.add(rails);
        }
        this.targetLayer = this.scene.add.container();
        this.effects = this.scene.add.graphics();
        playfield.add([this.targetLayer, this.effects]);
        this.prepareWave();
        this.status = this.label(0, this.touch ? -286 : -184, '', 28, CREAM);
        this.hud = this.label(0, 210, '', 29);
        const barY = this.touch ? 230 : 242;
        const gutter = this.scene.add.rectangle(0, barY, WIDTH, 12, 0x21131a).setStrokeStyle(2, 0x9b663a);
        this.content.add(gutter);
        this.timeBar = this.scene.add.rectangle(LEFT + 3, barY, WIDTH - 6, 6, 0xf0b961).setOrigin(0, 0.5);
        this.content.add(this.timeBar);
        this.ammo = this.label(this.touch ? -345 : -277, this.touch ? 315 : 300, '', 30, GOLD);
        this.button(this.touch ? 338 : 305, this.touch ? 332 : 300, this.touch ? 590 : 410, t(this.touch ? 'reloadTouch' : 'reload'),
            () => this.reload(), 'gallery-reload', this.touch ? 39 : 30);
        this.feedback = this.label(this.touch ? -345 : 0, this.touch ? 370 : 358, '', 24, GOLD);
        this.render();
    }

    private prepareWave(): void {
        this.wave = galleryWave(this.course, this.run!.wave, Math.random, this.touch);
        this.remaining = new Set(this.wave.targets);
        this.targetLayer.removeAll(true);
        this.signs.clear();
        for (const target of this.wave.targets) {
            const sign = this.sign(target.kind).setVisible(false);
            this.signs.set(target, sign);
            this.targetLayer.add(sign);
        }
        this.elapsed = 0;
        this.interlude = 0;
        this.feedbackUntil = 0;
        this.impact = null;
    }

    private update(delta: number): void {
        const run = this.run;
        if (!run) return;
        this.elapsed += delta;
        run.tick(this.elapsed);
        if (this.elapsed >= this.wave.endsAt) {
            this.interlude += delta;
            if (this.interlude > 1050) {
                if (run.wave < 2 || (run.wave === 2 && run.bonusReady)) {
                    run.nextWave();
                    this.prepareWave();
                    this.services.sfx('sfx_gallery_wave');
                } else {
                    this.finishRun(run);
                    return;
                }
            }
        }
        this.render();
    }

    private shoot(x: number, y: number): void {
        const run = this.run;
        if (!run || this.interlude || this.elapsed < 600) return;
        const target = galleryTargetAt(this.remaining, this.elapsed, x, y, this.touchRadius);
        const wasReloading = run.reloadUntil !== 0;
        const points = run.shoot(target?.kind, this.elapsed);
        if (points === undefined) {
            if (!wasReloading && run.reloadUntil) this.services.sfx('sfx_gallery_reload');
            this.render();
            return;
        }
        if (target) this.remaining.delete(target);
        this.impact = { x: LEFT + x, y: TOP + y, at: this.elapsed, color: points > 0 ? 0xffe088 : points < 0 ? 0xeb8b8b : 0xe7d9bb };
        this.services.sfx(points > 0 ? (target?.kind === 'star' ? 'sfx_gallery_star' : target?.kind === 'bell' ? 'sfx_gallery_wave' : 'sfx_gallery_hit')
            : points < 0 ? 'sfx_gallery_foul' : 'sfx_gallery_miss');
        this.feedback.setText(points > 0 ? `+${points}` : points < 0 ? `${points} · ${t('friendly')}` : t('miss'));
        this.feedbackUntil = this.elapsed + 780;
        this.render();
    }

    private reload(): void {
        if (!this.run || this.interlude) return;
        const wasReloading = this.run.reloadUntil !== 0;
        this.run.reload(this.elapsed);
        if (!wasReloading && this.run.reloadUntil) this.services.sfx('sfx_gallery_reload');
        this.render();
    }

    private render(): void {
        const run = this.run!;
        const { score, streak, ammo, config, reloadUntil, wave } = run;
        const touchRadius = this.touchRadius;
        for (const [target, sign] of this.signs) {
            const visible = this.remaining.has(target) && galleryTargetActive(target, this.elapsed);
            sign.setVisible(visible);
            if (visible) {
                const p = galleryPosition(target, this.elapsed, touchRadius);
                sign.setPosition(LEFT + p.x, TOP + p.y);
            }
        }
        this.effects.clear();
        if (this.impact) {
            const age = (this.elapsed - this.impact.at) / 210;
            if (age >= 1) this.impact = null;
            else this.effects.lineStyle(3, this.impact.color, 1 - age)
                .strokeCircle(this.impact.x, this.impact.y, 7 + age * 23);
        }
        const stage = this.interlude
            ? wave === 2 && run.bonusReady ? t('bonusUnlocked') : t('waveOver')
            : wave === 3 ? t('bonus') : `${t('wave')} ${wave + 1} / 3`;
        this.status.setText(`${t(`course.${this.course}`)}    ·    ${stage}`);
        this.hud.setText(`${t('score')} ${score}     ·     ${t('streak')} ×${streak}     ·     ${t('accuracy')} ${Math.round(run.accuracy * 100)}%`);
        this.timeBar.setScale(Math.max(0, 1 - this.elapsed / this.wave.endsAt), 1);
        this.ammo.setText(reloadUntil ? `${t('reloading')} ${((reloadUntil - this.elapsed) / 1000).toFixed(1)}`
            : `${t('ammo')}   ${'● '.repeat(ammo)}${'○ '.repeat(config.capacity - ammo)}`);
        this.feedback.setVisible(this.elapsed < this.feedbackUntil);
    }

    private sign(kind: GalleryTargetKind): GameObjects.Image | GameObjects.Graphics {
        const key = `gallery_target_${kind}`;
        const radius = gallerySignRadius(kind, this.touch);
        if (this.hasArt(key)) {
            const diameter = 2 * radius;
            return this.scene.add.image(0, 0, key).setDisplaySize(diameter, diameter);
        }
        const graphics = this.scene.add.graphics();
        const x = 0, y = 0;
        const r = radius * 0.91;
        graphics.fillStyle(0x101921, 0.6).fillCircle(x + 4, y + 6, r);
        graphics.fillStyle(COLORS[kind]).fillCircle(x, y, r);
        graphics.lineStyle(4, 0xfff2d6).strokeCircle(x, y, r - 3);
        graphics.lineStyle(3, 0x263346);
        if (kind === 'flake') {
            for (let i = 0; i < 3; i++) {
                const angle = i * Math.PI / 3;
                const dx = Math.cos(angle) * r * 0.6, dy = Math.sin(angle) * r * 0.6;
                graphics.lineBetween(x - dx, y - dy, x + dx, y + dy);
            }
            graphics.strokeCircle(x, y, r * 0.26);
        } else if (kind === 'bell') {
            graphics.fillStyle(0x3e2734).fillRoundedRect(x - r * 0.36, y - r * 0.48, r * 0.72, r * 0.73, r * 0.34);
            graphics.fillRoundedRect(x - r * 0.53, y + r * 0.12, r * 1.06, r * 0.2, r * 0.08);
            graphics.fillCircle(x, y + r * 0.44, r * 0.12);
        } else if (kind === 'star') {
            graphics.fillStyle(0x614024).beginPath().moveTo(x, y - r * 0.71);
            for (let i = 1; i < 10; i++) {
                const angle = -Math.PI / 2 + i * Math.PI / 5;
                const length = r * (i % 2 ? 0.31 : 0.71);
                graphics.lineTo(x + length * Math.cos(angle), y + length * Math.sin(angle));
            }
            graphics.closePath().fillPath();
        } else {
            graphics.fillStyle(0x39263d).fillTriangle(x - 24, y - 24, x - 5, y - 12, x - 17, y + 6);
            graphics.fillTriangle(x + 24, y - 24, x + 5, y - 12, x + 17, y + 6);
            graphics.fillCircle(x, y + 4, r * 0.49);
            graphics.fillStyle(0xfff2d6).fillCircle(x - 7, y, 3).fillCircle(x + 7, y, 3);
            graphics.lineStyle(4, 0x39263d).lineBetween(x - 26, y + 24, x + 26, y - 24);
        }
        return graphics;
    }

    private finishRun(run: GalleryRun): void {
        const state = this.services.state;
        const record = run.score > run.config.record;
        const best = state.galleryScores[this.course] ?? 0;
        const newBest = run.score > best;
        const firstRecord = !this.arcade && record && !state.hasFlag('FAIR_GALLERY_RECORD');
        if (newBest) state.galleryScores[this.course] = run.score;
        if (firstRecord) state.setFlag('FAIR_GALLERY_RECORD');
        if (newBest || firstRecord) this.services.checkpoint();
        this.services.sfx(record ? 'sfx_gallery_record' : 'sfx_gallery_wave');
        this.run = null;
        this.frame(t(`course.${this.course}`));
        this.label(0, -94, run.rank(), 104, GOLD).setFontStyle('bold').setStroke('#542a20', 8);
        if (record) {
            for (const x of [-120, 120]) this.content.add(this.sign('star').setPosition(x, -94));
        }
        this.label(0, -13, `${t('score')} ${run.score}  ·  ${t('spitzRecord')} ${run.config.record}`, 38);
        this.label(0, 33, `${t('accuracy')} ${Math.round(run.accuracy * 100)}%    ·    ${t('bestStreak')} ×${run.bestStreak}`, 28);
        this.label(0, 88, `${t('stars')} ${run.stars}    ·    ${t('fouls')} ${run.penalties}`, 28);
        this.label(0, 148, firstRecord ? t('creditsUnlocked') : record ? t('recordBroken') : t('tryAgain'), 30, GOLD);
        this.label(0, 213, firstRecord ? t('spitzReaction') : run.wave === 3 ? t('bonusPlayed') : t('bonusRule'), 24);
        this.button(-250, 304, 355, t('retry'), () => this.start(this.course), 'gallery-retry');
        this.button(250, 304, 355, t('courses'), () => this.menu(), 'gallery-courses');
    }
}
