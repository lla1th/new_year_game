import { Scene, type GameObjects, type Input, type Textures, type Tweens } from 'phaser';
import { bus, type GameEvents, type SceneCursor } from '../../events';
import { GAME_HEIGHT, GAME_WIDTH, type NoteId, type Facing, type FlagId, type ItemId, type LevelId, type MoodId, type PuzzleId, type SpeakerId } from '../data/types';
import { colorFromKey, ensureTexture, isPlaceholder } from '../assets/placeholder';
import { evictIdleMusic, evictOtherLevelPictures, isDistrictMusic, loadLevelAssets } from '../assets/loadLevelAssets';
import { animOwner, firstAnimated, playVisualOnce, showVisual, walkAnimChoices, type WalkChoice } from '../assets/anims';
import { getGameData } from '../data/gameData';
import type { TalkResult } from '../data/schemas';
import { availableTopics } from '../talk/topics';
import { isDebug } from '../debug';
import { screenMap } from '../script/screenMap';
import { isEditorMode } from '../../editor/flag';
import { ScriptAbortedError } from '../scene/game';
import { ActiveHighlights, resolveHighlight, type ResolvedMode, type ResolvedObject } from '../scene/highlight';
import type { HotspotDef, LevelMap, SpriteDef } from '../map/parseTiledMap';
import { NavGrid } from '../nav/NavGrid';
import { facingFromVector, moveDirFromVector, type MoveDir } from '../nav/facing';
import { distance, type Vec2 } from '../nav/geometry';
import { advanceWalk, continuingSpeed, crossedHeelContact, walkFrameForSpeed, WALK_FRAME_COUNT, WALK_START_PHASE, WALK_TRANSITION_FRAMES } from '../nav/walkMotion';
import { ScriptRunner, type ScriptContext } from '../script/ScriptRunner';
import type { HotspotScript, LevelScript, ScreenScript, Step } from '../script/types';
import { inspectSteps, itemSteps, leadsAway, needsLoupe, useSteps } from '../script/selectSteps';
import { whereHint } from '../levels/doorHints';
import { HintSystem } from '../systems/HintSystem';
import { FROST_TINT, isFrozen } from '../systems/frozen';
import { SpitzEpisode } from './SpitzEpisode';
import { ShadowEncounter } from './ShadowEncounter';
import { ghostCaughtFlair } from './ghostCaughtFlair';
import { shadowSighting } from '../systems/shadowSightings';
import { smokeForSnailLine } from '../systems/snailSmoke';
import { uiState } from '../../ui/uiState';
import { canvasButton, canvasLabel, UI_FONT, UI_GOLD } from '../../ui/canvasTheme';
import { pickAmbient, placeBubble } from '../systems/ambient';
import { routeStep } from '../systems/route';
import { skatingPose } from '../systems/skating';
import { depthScaleAt } from '../systems/depthScale';
import { foregroundParts, isInFrontOfPoint } from '../systems/foreground';
import { followScrollX, zoomScrollX } from '../systems/camera';
import { hasMatchedNpcLoops, npcAnimKey, npcGestureInProgress, spritesForSpeaker } from '../systems/npcAnim';
import { backgroundFor, isSpriteShown } from '../systems/spriteRules';
import { GOALS } from '../levels/goals';
import { canOpenMap, travelStatus } from '../map/cityAccess';
import { exitSide, hitTestHotspots, hitTestNearbyExits, hitTestTouch, isHotspotActive } from '../systems/hotspots';
import { gameState } from '../../state/gameState';
import { saveGame } from '../../state/SaveService';
import { getAnim, getCutscene, getLevelVisual, isVideoCutscene } from './registry';
import { createScreen, type OverlayScreen, type OverlaySceneData } from './OverlayScene';
import { openShortcut } from './overlayClose';
import { backgroundContour } from './interactionContours';
import { buildAtmosphere } from './sceneAtmosphere';
import { buildAmbientMotion } from './ambientMotion';
import { buildResidentMotion } from './residentMotion';
import { buildFactoryMotion } from './factoryMotion';
import { buildFairMotion } from './fairMotion';
import { buildSquareMotion } from './squareMotion';
import { buildTownLights, SQUARE_CORE } from './townLights';
import { characterLighting, createContactShadow, groundSquareProp, groundWorkplace } from './characterGrounding';
import { applyNameChoice, applySpitzName } from '../data/names';
import { CROSSFADE_MS, getAudio } from '../audio/AudioManager';
import { ambientForLevel, musicForScreen } from '../audio/volume';
import { MIN_TOUCH_CSS } from '../../ui/stage';
import { isTouchDevice } from '../../ui/fullscreen';
import { releaseAction, DRAG_THRESHOLD_PX, LONG_PRESS_MS } from '../../ui/input/press';
import { mobileAssets, pixelAlpha, pixelScale } from '../assets/mobile';

/** Rejection reason of walkTo() when the walk is replaced by a new one. */
export class WalkInterruptedError extends Error {
    constructor () {
        super('walk interrupted');
        this.name = 'WalkInterruptedError';
    }
}

export interface LevelSceneData { script?: LevelScript; screen?: string }

/** Resolves a level script by id (set by the app; avoids an import cycle with levels/index). */
export type LevelResolver = (level: LevelId) => LevelScript | undefined;

/** Половина иконки тащимого предмета (Inventory.vue `.ghost` 120×120): имя цели пишется над ней. */
const ITEM_GHOST_HALF = 64;
const WALK_SPEED = 300;        // px/s in 1920×1080 coordinates
const SIDE_WALK = {
    step: 'ksyusha_t17',
    inbetween: 'ksyusha_t17_inbetween',
    transition: 'ksyusha_t17_transition',
};
const WALK_TEXTURES = {
    l: SIDE_WALK,
    r: SIDE_WALK,
    d: {
        step: 'ksyusha_walk_front',
        inbetween: 'ksyusha_walk_front_inbetween',
        transition: 'ksyusha_walk_front_transition',
    },
    u: {
        step: 'ksyusha_walk_back',
        inbetween: 'ksyusha_walk_back_inbetween',
        transition: 'ksyusha_walk_back_transition',
    },
};
const TURN_SETTLE_MS = 125;
const FULL_POSE_ORIGIN_Y = 378 / 384;  // the shared sole baseline
const FULL_POSES = { d: 'ksyusha_full_front', u: 'ksyusha_full_back', r: 'ksyusha_full_side', l: 'ksyusha_full_side' };
const BOB_HEIGHT = 6;          // px
const BOB_PERIOD_MS = 350;
const TILT_DEG = 3;
const USE_POSE_MS = 300;
const LOUPE_POSE_MS = 650;
const IDLE_TURN_DELAY_MS = 600;
const IDLE_TURN_FRAME_MS = 40;
const IDLE_TURN_COUNT = 6;
const IDLE_TURN_TEXTURE = 'ksyusha_idle_turn';
const BLINK_INTERVAL_MS = 3800;
const BLINK_DURATION_MS = 140;
const PHONE_IDLE_MS = 12000;
const PHONE_DURATION_MS = 4000;
const PHONE_INTERVAL_MS = 20000;
const HIGHLIGHT_MS = 2000;
const OUTLINE_SPRITES: Record<string, readonly string[]> = {
    bryuzgin: ['bryuzgin_thawed', 'bryuzgin'],
    fifa_finale: ['fifa_finale', 'fifa_standing'],
    cabinet: ['cabinet_open'],
    cage: ['cage_hung', 'cage_open', 'cage_back', 'cage_front'],
    cage_latch: ['cage_front'],
    twins: ['tik_cage', 'tak_cage'],
    gap: ['gap_fur'],
    gate: ['gate_closed', 'gate_open'],
    lever: ['lever_up', 'lever'],
    owl: ['owl_awake', 'owl'],
    shed: ['shed_snowdrift'],
    sleigh: ['sleigh_back', 'sleigh_front', 'sleigh_parked_back', 'sleigh_parked_front'],
    snowman: ['snowman_cork', 'snowman'],
    sveta: ['sveta_thawed', 'sveta'],
    table: ['table_notebook', 'table_tangerine'],
};
const SPITZ_FOLLOW_DIST = 80;

function holidayDestination(level: LevelId, screen?: string | null): boolean {
    return (level === 'SQUARE' && ['square', 'tree', 'bar'].includes(screen ?? 'square'))
        || (level === 'HOME' && screen === 'street');
}
const SPITZ_SPEED_BONUS = 60;
const SPITZ_SPEED = WALK_SPEED + SPITZ_SPEED_BONUS;
const SPITZ_STEP_PX = 64;
const SPITZ_IDLE = 'spitz_idle_wag';
const SPITZ_ORIGIN_Y = 184 / 192;
const SPITZ_WALK = { step: 'spitz_trot', inbetween: 'spitz_trot_inbetween', transition: 'spitz_trot_transition' };
const SPITZ_ACTIONS = {
    sniff: 'spitz_sniff_once', listen: 'spitz_listen_once', bark: 'spitz_bark_once',
    sneeze: 'spitz_sneeze_once', crawlOut: 'spitz_crawl_out_once',
};
const SPITZ_ACTION_KEYS = new Set(Object.values(SPITZ_ACTIONS));
const SNAIL_IDLE = 'snail_idle_loop';
const SNAIL_TALK = 'snail_talk_loop';
const SNAIL_PUFF = 'snail_puff_once';
const LEKHA_CALL = 'lekha_express_talk_call';
const SNAIL_EXHALE_FRAME = 3;
const SNAIL_PUFF_DELAY_MS = 8000;
const SNAIL_DIALOG_PUFF_MS = 950;
const KSYUSHA_W = 90;
const KSYUSHA_H = 360;
const SPITZ_W = 120;
const SPITZ_H = 90;
// These characters sit on props or appear above the walkable floor.
const SUPPORTED_NPCS = new Set([
    'blesk_hung', 'crow', 'owl', 'owl_awake', 'snail', 'tik', 'tak', 'tik_cage', 'tak_cage', 'ksyusha_caged',
]);
const SPRITE_PLACEHOLDER_W = 64;
const SPRITE_PLACEHOLDER_H = 128;
const OUTLINE_DEPTH = 900_000;
const ZOOM_MS = 500;
const FADE_MS = 400;
const THAW_MS = 600;
const ZOOM_LEVEL = 1.6;
const CAPTION_DEPTH = 950_000;
const DEBUG_DEPTH = 1_000_000;
/** Screen change: a night-blue curtain sweeps across in the direction Ksyusha leaves, then sweeps on to reveal the new screen. */
const CURTAIN_DEPTH = 2_000_000;
const CURTAIN_COLOR = 0x0b1230;
const CURTAIN_EDGE = 260;       // px of the feathered leading edge
const CURTAIN_STRIPS = 20;
const CURTAIN_COVER_MS = 520;
const CURTAIN_REVEAL_MS = 560;
const EXIT_STRIDE_PX = 220;     // she keeps walking past the exit point while the curtain closes
const ENTRY_STRIDE_PX = 200;    // and walks in from the edge of the new screen
const ENTRY_EDGE_ZONE = 420;    // only when the arrival point is this close to the edge she enters from

type Pose = 'idle' | 'use' | 'talk' | 'hihik' | 'loupe';
const LOUPE_POSE = 'ksyusha_full_loupe';
const KSYUSHA_POSE_VISUALS: Record<Pose, string> = {
    idle: 'ksyusha_idle_loop',
    talk: 'ksyusha_talk_loop',
    use: 'ksyusha_use_once',
    hihik: 'ksyusha_hihik_once',
    loupe: LOUPE_POSE,
};
type SpitzAction = keyof typeof SPITZ_ACTIONS;
const POSES: readonly Pose[] = ['idle', 'use', 'talk', 'hihik'];
type WalkTurn = { phase: number; speed: number; direction: MoveDir };
type Walk = {
    resolve: () => void;
    reject: (error: Error) => void;
    speed: number;
    maxSpeed: number;
    remaining: number;
    phase: number;
    turn?: WalkTurn;
};
/** World 1 sprites are drawn small (≈48–56 px high) and shown ×4 with sharp pixels. */

export class LevelScene extends Scene
{
    static resolveLevel: LevelResolver = () => undefined;

    private pendingStart: LevelSceneData = {};

    // level
    private script: LevelScript | null = null;
    private screenId = '';
    private screen: ScreenScript | null = null;
    map: LevelMap;
    nav: NavGrid;
    private navigationBlockers: LevelMap['blockers'] = [];
    private navigationGateClosed = false;
    private sprites = new Map<string, GameObjects.Sprite>();
    /** Frozen state of sprites with `frozenUntil` (name → frozen), to play the thaw once when the flag appears. */
    private frozen = new Map<string, boolean>();
    private bgImage: GameObjects.Image | null = null;
    private fairCounter: GameObjects.Image | null = null;
    private syncAtmosphere?: ReturnType<typeof buildAtmosphere>;
    private updateAmbientMotion?: ReturnType<typeof buildAmbientMotion>;
    private residentMotion?: ReturnType<typeof buildResidentMotion>;
    /** Работающие машины цеха; запуск (`cutscenes/factory.ts`) включает их по очереди. */
    factoryMotion?: ReturnType<typeof buildFactoryMotion>;
    /** Карусель ярмарки. */
    fairMotion?: ReturnType<typeof buildFairMotion>;
    /** Огни города, которые загораются на площади вслед за делами Ксюши. */
    private townLights?: ReturnType<typeof buildTownLights>;
    private squareMotion?: ReturnType<typeof buildSquareMotion>;
    private hasWalkFrames = false;
    private readonly walkDirections = new Set<MoveDir>();
    private runner: ScriptRunner;
    hints: HintSystem | null = null;
    private loading = false;
    private transitioning = false;
    private levelGeneration = 0;
    /** District track being prepared or playing (prepareMusic); null — the scene is stopped. */
    private musicKey: string | null = null;
    /** Камера занята зумом к головоломке — слежение за Ксюшей выключено. */
    private cameraLocked = false;
    /** Режим редактора `?edit=1`: без скриптов, кликов, ходьбы, сохранений и слежения камеры. */
    private readonly editorMode = isEditorMode();
    /** Эпизод «играем за шпица» (P-CAGE); null — обычная игра. */
    private episode: SpitzEpisode | null = null;
    private shadowEncounter: ShadowEncounter | null = null;
    /** Игрок тащит предмет: ходячие жители замирают, чтобы в них можно было попасть. */
    private itemDragging = false;

    // characters
    ksyusha: GameObjects.Sprite;
    spitz: GameObjects.Sprite | null = null;
    spitzFollows = true;
    private spitzParked = false;
    private restSpot?: { origin: Vec2; facing: Facing; point: Vec2 | null };
    private nameCancel: (() => void) | null = null;
    private talkCancel: (() => void) | null = null;
    private pos: Vec2 = { x: 0, y: 0 };
    private facing: Facing = 'dr';
    private moveDir: MoveDir = 'd';     // screen direction of the current walk step (4-direction walk frames)
    private pose: Pose = 'idle';
    private restingThreeQuarter = false;
    private snailIdleElapsed = 0;
    private snailSpeaking = false;
    private snailPuffedThisLine = false;
    private readonly snailSmokeCues: string[] = [];
    private snailHasExhaled = false;
    private idleElapsed = 0;
    private idleDetailKey: string | undefined;
    private trail: Vec2[] = [];
    private spitzDetour: Vec2[] = [];
    private spitzMoving = false;
    private spitzSpeed = 0;
    private spitzWalkTween: Tweens.Tween | null = null;
    private spitzWalkId = 0;
    private spitzPhase = SPITZ_STEP_PX / 2;
    private hasSpitzFrames = false;
    private lighting: ReturnType<typeof characterLighting>;
    private ksyushaShadow: GameObjects.Image;
    private spitzShadow: GameObjects.Image | null = null;
    private readonly npcShadows = new Map<GameObjects.Sprite, { image: GameObjects.Image | GameObjects.Container; contact?: Vec2 }>();

    // walking
    private path: Vec2[] = [];
    private walk: Walk | null = null;
    private bob = { y: 0, angle: 0 };
    private bobTweens: Tweens.Tween[] = [];

    // interaction
    private busy = false;               // a hotspot action is running (walking to it or its script)
    private scriptPhase = false;        // the script part of an action / onEnter / cutscene is running
    /** Running scripts, innermost last. A script lives while its `gen` is the current level generation. */
    private readonly scriptLives: { gen: number }[] = [];
    private talking = 0;                // say/dialog in progress
    private hoverId: string | null = null;
    private cursorKind: SceneCursor = 'default';
    private highlightUntil = 0;
    /** Постоянные подсветки из действий (`g.highlight`); не сохраняются. */
    private readonly activeHighlights = new ActiveHighlights();
    private lastWrongKey: string | undefined;
    /** Реплики мимоходом: кто уже говорил в этот визит, и таймер проверки. */
    private ambientSaid = new Set<string>();
    private ambientElapsed = 0;
    /** Сколько реплик разговора пары (`ScreenDef.banter`) уже прозвучало в этот визит. */
    private banterSaid = 0;
    /** Единственное облачко реплики мимоходом: едет за жителем, пока не истечёт `until`. */
    private ambientBubble: { text: GameObjects.Text; name: string; until: number; sprite?: GameObjects.Sprite; restorePose?: () => void } | null = null;
    /** Когда можно бросить следующую реплику мимоходом (время сцены, мс). */
    private ambientNextAt = 0;
    /** Верхняя непрозрачная строка кадра (`texture|frame` → доля высоты кадра): макушка жителя. */
    private readonly opaqueTopCache = new Map<string, number>();
    private nameTag: GameObjects.Text | null = null;
    private touch: { pt: Vec2; screenPt: Vec2; t0: number; dragged: boolean; timer: { remove: () => void } } | null = null;
    private tapFlash: { id: string; until: number } | null = null;
    private outlineGfx: GameObjects.Graphics | null = null;
    private outlinedSprites = new Set<GameObjects.Sprite>();
    private outlineFilters = new WeakSet<GameObjects.Sprite>();
    private spitzHovered = false;
    private debugGfx: GameObjects.Graphics | null = null;
    private offBus: (() => void)[] = [];
    private actionHotspot: HotspotDef | null = null;
    /** Set while an exit hotspot is being used: which way Ksyusha leaves the screen. */
    private exitHeading: { side: 'left' | 'right'; facing: Facing } | null = null;
    private movingHotspots = new Map<string, (delta: number) => void>();
    /** Ходячие жители без хотспота (с хотспотом — через animateHotspot). */
    private walkers = new Map<string, (delta: number) => void>();
    private pendingNpcSpeech = new Map<GameObjects.Sprite, () => void>();
    private screens = new Map<PuzzleId, OverlayScreen>();
    private skipCutscene: (() => void) | null = null;
    /** После смены экрана шторка ещё закрыта: открыть её перед первым видимым шагом (см. `goto`). */
    private pendingReveal: (() => Promise<void>) | null = null;
    /** Новый экран ещё закрыт: его музыка ждёт — вдруг первым идёт ролик, и тема оборвалась бы на первых нотах. */
    private musicHeld = false;
    private pendingTalk = new Set<() => void>();   // resolvers of say/dialog promises waiting for the UI
    private placeholderBoxes: { h: HotspotDef; objs: GameObjects.Components.Visible[] }[] = [];

    constructor ()
    {
        super('LevelScene');
    }

    // --- public API -------------------------------------------------------

    /** Current pose direction. */
    get currentFacing (): Facing { return this.facing; }

    /** Current position of Ksyusha's feet (copy). */
    get position (): Vec2 { return { x: this.pos.x, y: this.pos.y }; }

    get isWalking (): boolean { return this.walk !== null; }

    get isTransitioning (): boolean { return this.transitioning; }

    /** Редактор: перезагрузить экран (после правки раскладки) без скриптов входа. */
    editorReload (script: LevelScript, screen: string): Promise<void> { return this.loadLevel(script, screen, true); }

    get isBusy (): boolean { return this.busy || this.scriptPhase || this.talking > 0 || this.loading || this.transitioning; }

    get currentLevel (): LevelScript | null { return this.script; }

    get currentScreenId (): string { return this.screenId; }
    /** Экран, с которого пришли: точки `spawn_from_<экран>` и `spitz_from_<экран>` задают место появления. */
    private arrivedFrom = '';

    /** Game state for level visuals and animations. */
    registryState (): typeof gameState { return gameState; }

    /** A sprite placed through the Tiled `sprites` layer, by its name. */
    getSprite (name: string): GameObjects.Sprite | undefined { return this.sprites.get(name); }

    /** Keeps a moving NPC's interaction geometry aligned with its map sprite. */
    animateHotspot (id: string, advance: (delta: number) => void): void
    {
        if (this.movingHotspots.has(id)) return;
        const sprite = this.getSprite(id);
        const hotspot = this.map.hotspots.find(h => h.id === id);
        if (!sprite || !hotspot) return;
        const start = { x: sprite.x, y: sprite.y };
        const shape = hotspot.shape.map(p => ({ ...p }));
        const approach = { ...hotspot.approach };
        this.movingHotspots.set(id, delta => {
            advance(delta);
            const dx = sprite.x - start.x;
            const dy = sprite.y - start.y;
            for (const [i, p] of hotspot.shape.entries()) {
                p.x = shape[i].x + dx;
                p.y = shape[i].y + dy;
            }
            hotspot.approach.x = approach.x + dx;
            hotspot.approach.y = approach.y + dy;
        });
    }

    /** Ходячий житель: идёт по точкам `route`, на реплике и при клике по нему стоит. */
    private startRoute (def: SpriteDef): void
    {
        const spr = this.sprites.get(def.name);
        const points = (def.route ?? []).map(r => this.map.points[r]);
        if (!spr || points.length < 2) return;
        if (def.name === 'skaters') {
            // На повороте замедляются. Лезвия проходят по двум дугам, а не по прямой туда-обратно.
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
            const middle = (points[0].x + points[1].x) / 2;
            const radius = (points[0].x - points[1].x) / 2;
            const shadow = createContactShadow(this, 0x273264, 265, 26).setAlpha(0.44).setVisible(true);
            let angle = 0;
            this.animateHotspot(def.name, delta => {
                if (!reduced.matches && !uiState.dialogActive && !uiState.mapOpen && !uiState.notebookOpen
                    && this.actionHotspot?.id !== def.name && this.ambientBubble?.name !== def.name) {
                    angle += Math.min(delta, 80) * 0.00042;
                }
                const pose = skatingPose(angle, reduced.matches || this.actionHotspot?.id === def.name
                    || this.ambientBubble?.name === def.name);
                const y = points[0].y + pose.dy;
                spr.setPosition(middle - radius * Math.cos(angle), y).setDepth(y).setFlipX(pose.flip);
                if (!isPlaceholder(def.texture)) {
                    spr.setFrame(pose.frame).setOrigin(0.5, pose.blade / 512).setScale((def.scale ?? 1) * pose.scale);
                }
                shadow.setPosition(spr.x, y).setDepth(y - 1).setVisible(spr.visible)
                    .setDisplaySize(265 * pose.scale, 26 * pose.scale);
            });
            return;
        }
        let state = { pos: { x: spr.x, y: spr.y }, index: 0, pausedFor: 0 };
        const walk = npcAnimKey(def, 'walk');
        const play = (kind: 'idle' | 'walk') => {
            const key = npcAnimKey(def, kind);
            if (this.anims.exists(key) && spr.anims.currentAnim?.key !== key) showVisual(spr, key);
        };
        const advance = (delta: number) => {
            if (!spr.active || !spr.visible || this.frozen.get(def.name)) return;
            if (delta === 0 || uiState.dialogActive || this.actionHotspot?.id === def.name || this.ambientBubble?.name === def.name) {
                if (spr.anims.currentAnim?.key === walk) play('idle');
                return;
            }
            const r = routeStep(state.pos, points, state.index, 120, delta, 2500, state.pausedFor);
            state = { pos: r.pos, index: r.index, pausedFor: r.pausedFor };
            spr.setPosition(r.pos.x, r.pos.y).setDepth(r.pos.y);
            if (r.dx !== 0) spr.setFlipX(r.dx < 0);
            play(r.moving ? 'walk' : 'idle');
        };
        if (this.map.hotspots.some(h => h.id === def.name)) this.animateHotspot(def.name, advance);
        else this.walkers.set(def.name, advance);
    }

    /** Teleports Ksyusha (cutscenes / animations). */
    placeKsyusha (p: Vec2): void
    {
        this.cancelWalk();
        this.stopBob();
        this.restingThreeQuarter = false;
        this.idleElapsed = 0;
        this.applyTexture();
        this.pos = { x: p.x, y: p.y };
        this.trail = [{ ...this.pos }];
        this.syncSprite();
    }

    setFacing (f: Facing, dir: MoveDir = f.startsWith('u') ? 'u' : 'd'): void
    {
        if (this.facing !== f || this.moveDir !== dir) {
            this.restingThreeQuarter = false;
            this.idleElapsed = 0;
        }
        this.facing = f;
        this.moveDir = dir;
        this.applyTexture();
    }

    /** A standalone spitz for cutscenes or for the follower. */
    createSpitzSprite (p: Vec2): GameObjects.Sprite
    {
        if (this.hasSpitzFrames) {
            return this.add.sprite(p.x, p.y, 'spitz_idle', 0).setOrigin(0.5, SPITZ_ORIGIN_Y)
                .setScale(this.depthFactor(p)).setTint(this.lighting.tint).play(SPITZ_IDLE);
        }
        const idle = `spitz_${this.charStyle()}_idle`;
        const texture = animOwner(idle)?.key ?? ensureTexture(this, idle, SPITZ_W, SPITZ_H, characterName('spitz'));
        const sprite = this.add.sprite(p.x, p.y, texture).setOrigin(0.5, 1);
        showVisual(sprite, idle);
        sprite.setScale(this.depthFactor(p)).setTint(this.lighting.tint);
        return sprite;
    }

    hasSpitzAction (action: SpitzAction): boolean
    {
        return this.hasSpitzFrames && this.anims.exists(SPITZ_ACTIONS[action]);
    }

    playSpitzAction (sprite: GameObjects.Sprite, action: SpitzAction): Promise<void>
    {
        if (!sprite.active || !this.hasSpitzAction(action) || this.spitzActing(sprite)) return Promise.resolve();
        if (sprite === this.spitz) this.spitzSpeed = 0;
        return playVisualOnce(sprite, SPITZ_ACTIONS[action], SPITZ_IDLE);
    }

    private spitzActing (sprite: GameObjects.Sprite): boolean
    {
        const key = sprite.anims.currentAnim?.key;
        return sprite.anims.isPlaying && key !== undefined && SPITZ_ACTION_KEYS.has(key);
    }

    /** Shows (or creates) the spitz at `p` and makes him follow Ksyusha. */
    showSpitz (p: Vec2): GameObjects.Sprite
    {
        if (!this.spitz) {
            this.spitz = this.createSpitzSprite(p);
            this.spitzShadow = createContactShadow(this, this.lighting.shadow);
            this.spitzMoving = false;
        }
        this.spitz.setVisible(true).setPosition(p.x, p.y).setDepth(p.y);
        this.spitzSpeed = 0;
        this.spitzPhase = SPITZ_STEP_PX / 2;
        this.spitzDetour = [];
        this.trail = [{ x: p.x, y: p.y }, { ...this.pos }];
        return this.spitz;
    }

    /**
     * Walks Ksyusha to `target` (or to the nearest walkable point).
     * Resolves on arrival; rejects with WalkInterruptedError if a new walk replaces this one.
     */
    walkTo (target: Vec2, maxSpeed = WALK_SPEED, direct = false): Promise<void>
    {
        this.resetIdle();
        this.releaseParkedSpitz();
        const previous = this.walk;
        const previousTarget = this.path[0];
        this.cancelWalk();
        // `direct`: a straight line past the walkable area (off the screen edge at a transition).
        const path = direct ? [{ x: target.x, y: target.y }] : this.nav.findPath(this.pos, target);
        this.path = path;
        this.drawDebug();
        if (path.length === 0) {
            this.stopBob();
            this.applyTexture();
            return Promise.resolve();
        }
        this.restingThreeQuarter = false;
        let remaining = 0;
        let from = this.pos;
        for (const to of path) {
            remaining += distance(from, to);
            from = to;
        }
        const direction = moveDirFromVector(path[0].x - this.pos.x, path[0].y - this.pos.y);
        const shownStride = previous?.turn ?? (previous && this.walkDirections.has(this.moveDir) && previous.speed > 0 ? {
            phase: previous.phase, speed: previous.speed, direction: this.moveDir,
        } : undefined);
        const turn = this.walkDirections.has(direction) && shownStride?.direction !== direction ? shownStride : undefined;
        const resumed = previous?.turn?.direction === direction ? previous.turn : undefined;
        const speed = turn ? 0 : resumed?.speed ?? (previous && previousTarget
            ? continuingSpeed(previous.speed, this.pos, previousTarget, path[0]) : 0);
        return new Promise<void>((resolve, reject) => {
            this.walk = {
                resolve, reject, remaining, turn, maxSpeed,
                speed, phase: resumed?.phase ?? (speed > 0 && previous ? previous.phase : WALK_START_PHASE),
            };
            this.faceTowards(path[0]);   // also switches to the walk animation, if there is one
            if (!this.hasWalkFrames && !this.walkAnim()) this.startBob();
        });
    }

    /** Loads a level screen: map, background, characters; saves a checkpoint; then runs onEnter. */
    async loadLevel (script: LevelScript, screen?: string, deferOnEnter = false): Promise<void>
    {
        const screenId = screen ?? script.firstScreen;
        const screenScript = script.screens[screenId];
        if (!screenScript) throw new Error(`level ${script.levelId} has no screen "${screenId}"`);
        this.loading = true;
        this.levelGeneration++;
        if (this.episode) this.episode.abort();
        else this.stopSpitzWalk();
        this.episode = null;
        this.shadowEncounter = null;
        try {
            this.cancelWalk();
            this.stopBob();
            this.dropAmbientBubble();
            this.tweens.killAll();
            this.children.removeAll(true);
            this.pendingNpcSpeech.clear();
            this.sprites.clear();
            this.npcShadows.clear();
            this.frozen.clear();
            this.snailIdleElapsed = 0;
            this.snailSpeaking = false;
            this.snailPuffedThisLine = false;
            this.snailSmokeCues.length = 0;
            this.snailHasExhaled = false;
            this.bgImage = null;
            this.fairCounter = null;
            this.syncAtmosphere = undefined;
            this.updateAmbientMotion = undefined;
            this.residentMotion = undefined;
            this.factoryMotion = undefined;
            this.fairMotion = undefined;
            this.squareMotion = undefined;
            this.townLights?.destroy();
            this.townLights = undefined;
            this.movingHotspots.clear();
            this.walkers.clear();
            if (this.script?.levelId !== script.levelId) this.screens.clear();   // puzzle state lives until the level ends
            this.placeholderBoxes = [];
            this.outlineGfx = null;
            this.outlinedSprites.clear();
            this.highlightUntil = 0;
            this.activeHighlights.clear();
            this.tapFlash = null;
            this.spitzHovered = false;
            this.spitz = null;
            this.spitzFollows = true;
            this.spitzParked = false;
            this.spitzShadow = null;
            this.cameras.main.removeBounds().setZoom(1).setScroll(0, 0);
            this.busy = false;
            this.scriptPhase = false;
            this.hoverId = null;
            this.actionHotspot = null;

            const mapKey = `map:${screenScript.map}`;
            if (!screenScript.mapData) await this.loadFiles(l => { if (!this.cache.json.exists(mapKey)) l.json(mapKey, screenScript.map); });
            this.map = screenMap(screenScript, () => this.cache.json.get(mapKey));
            this.ambientSaid.clear();
            this.ambientElapsed = 0;
            this.banterSaid = 0;
            this.ambientNextAt = 0;
            this.nameTag = null;
            this.syncNavigation();
            const bgKey = this.map.background;   // a key of public/data/assets.json
            const manifest = getGameData()?.manifest;
            bus.emit('loading', { progress: 0 });
            // The old screen is destroyed above: other levels' pictures can go before the new ones arrive (GPU memory).
            if (manifest && this.script?.levelId !== script.levelId && !this.scene.isActive('OverlayScene')) {
                evictOtherLevelPictures(this, script.levelId, manifest);
                evictIdleMusic(this.cache.audio, manifest, k => getAudio()?.isUsing(k) ?? false);
            }
            // The music is loaded by updateMusic: only the track that has to sound.
            const files = manifest && { entries: manifest.entries.filter(e => !isDistrictMusic(e)) };
            if (files) await loadLevelAssets(this, script.levelId, files, undefined, p => bus.emit('loading', { progress: p }));

            this.arrivedFrom = this.screenId;
            this.script = script;
            this.screenId = screenId;
            this.screen = screenScript;
            gameState.levelId = script.levelId;
            gameState.screenId = screen ?? null;
            const visit = `${script.levelId}.${screenId}`;
            this.buildScene(bgKey);
            if (!this.editorMode && !gameState.visitedScreens.includes(visit)) gameState.visitedScreens.push(visit);
            const sighting = shadowSighting(script.levelId, screenId);
            if (!this.editorMode && sighting && !gameState.hasFlag(sighting.flag) && !gameState.hasFlag('MIDNIGHT')) {
                this.shadowEncounter = new ShadowEncounter(this, sighting, p => this.depthFactor(p), this.lighting);
            }
            this.hints ??= new HintSystem(GOALS, f => gameState.hasFlag(f));   // one goal list for the whole town
        } finally {
            this.loading = false;
            bus.emit('loading', { progress: null });
        }
        this.checkpoint();
        this.updateMusic();
        this.cursorKind = 'default';
        bus.emit('scene:ready', { levelId: script.levelId, screenId: screen ?? null });
        if (!deferOnEnter && !this.editorMode && screenScript.onEnter?.length) void this.runScript(screenScript.onEnter);
    }

    /** Sound effect (AudioManager; missing files are skipped silently). */
    playSfx (name: string, gain = 1, pan = 0): void
    {
        if (isDebug()) console.debug(`[sfx] ${name}`);
        getAudio()?.playSfx(name, gain, pan);
    }

    /** Music of the screen (or its district) and the district's background noise. */
    updateMusic (): void
    {
        if (!this.script || this.transitioning || this.musicHeld) return;
        const lvl = this.script.levelId;
        const audio = getAudio();
        const music = musicForScreen(lvl, this.map?.music, gameState.hasFlag('MIDNIGHT'));
        audio?.playMusic(music);   // not loaded yet: the old track fades out, prepareMusic starts the new one
        void this.prepareMusic(music);
        audio?.playAmbient(ambientForLevel(lvl));
    }

    /**
     * Keeps one district track in memory (~46 MB decoded): loads the wanted one and frees the rest once they
     * have faded out. On a phone the new track is loaded only after the old one is gone, never both at once.
     */
    private async prepareMusic (key: string): Promise<void>
    {
        const manifest = getGameData()?.manifest;
        if (!manifest || !this.script || this.musicKey === key) return;
        this.musicKey = key;
        const level = this.script.levelId;
        // window timers: the scene clock stands still while the game is paused.
        const faded = () => new Promise<void>(resolve => { window.setTimeout(resolve, CROSSFADE_MS + 200); });
        const evict = () => evictIdleMusic(this.cache.audio, manifest, k => k === key || (getAudio()?.isUsing(k) ?? false));
        if (!this.cache.audio.exists(key)) {
            if (mobileAssets()) {
                await faded();
                if (this.musicKey !== key) return;
                evict();
            }
            await loadLevelAssets(this, level, { entries: manifest.entries.filter(e => e.key === key) });
            getAudio()?.refresh();
        }
        await faded();
        if (this.musicKey === key) evict();
    }

    /** Camera fade out (true) / in (false), FADE_MS. */
    private fade (out: boolean, duration = FADE_MS): Promise<void>
    {
        const cam = this.cameras.main;
        return new Promise(resolve => {
            cam.once(out ? 'camerafadeoutcomplete' : 'camerafadeincomplete', () => resolve());
            if (out) cam.fadeOut(duration, 0, 0, 0);
            else cam.fadeIn(duration, 0, 0, 0);
        });
    }

    private syncNavigation (refresh = false): void
    {
        const { walkable, blockers, blockersUntil, closedBlockers, widthPx } = this.map;
        const closed = blockersUntil !== undefined && !gameState.hasFlag(blockersUntil);
        if (refresh && this.navigationGateClosed === closed) return;
        this.navigationGateClosed = closed;
        this.navigationBlockers = closed ? [...blockers, ...(closedBlockers ?? [])] : blockers;
        this.nav = new NavGrid(walkable, this.navigationBlockers, 16, widthPx, GAME_HEIGHT);
        this.spitzDetour = [];
        if (refresh) this.drawDebug();
    }

    /** Re-applies level visuals (call after state changes outside scripts). */
    refreshVisuals (): void
    {
        if (this.map?.blockersUntil) this.syncNavigation(true);
        for (const { h, objs } of this.placeholderBoxes) {
            const on = isHotspotActive(h, f => gameState.hasFlag(f));
            for (const o of objs) o.setVisible(on);
        }
        this.applyFrost();
        this.applySpriteRules();
        this.applyBackground();
        this.townLights?.sync();
        this.syncAtmosphere?.(gameState.hasFlag('MIDNIGHT'), gameState.hasFlag('FAIR_LIT'), gameState.hasFlag('FAIR_BULBS_IN'));
        this.updateAmbientMotion?.(0);
        this.factoryMotion?.update(0);
        this.fairMotion?.update(0);
        this.squareMotion?.update(0);
        if (this.script) getLevelVisual(this.script.levelId)?.(this);
    }

    /**
     * Frozen characters (`frozenUntil` on a map sprite): frost tint and a paused animation until the flag is set.
     * The first call of a screen applies the state at once; a later change plays the thaw.
     */
    private applyFrost (): void
    {
        for (const def of this.map?.sprites ?? []) {
            if (!def.frozenUntil) continue;
            const spr = this.sprites.get(def.name);
            if (!spr) continue;
            const now = isFrozen(def, f => gameState.hasFlag(f));
            const before = this.frozen.get(def.name);
            this.frozen.set(def.name, now);
            if (before === now) continue;
            if (now) {
                if (def.name === 'vasilisa' && this.map.background === 'bg_cave') {
                    spr.setTint(FROST_TINT, 0xffecd3, FROST_TINT, 0xffddbf);
                } else spr.setTint(FROST_TINT);
                const idle = npcAnimKey(def, 'idle');
                const frozenKey = npcAnimKey(def, 'frozen');
                if (this.textures.exists(frozenKey) && !isPlaceholder(frozenKey)) {
                    spr.anims.stop();
                    spr.setTexture(frozenKey);
                } else if (this.anims.exists(idle)) {
                    showVisual(spr, idle);
                    spr.anims.pause(spr.anims.currentAnim?.frames[0]);
                } else {
                    if (def.thawedTexture) showVisual(spr, def.texture);
                    spr.anims.pause();
                }
            } else {
                const thawed = def.thawedTexture;
                const hasThawedPose = thawed && this.textures.exists(thawed) && !isPlaceholder(thawed);
                if (hasThawedPose) showVisual(spr, thawed);
                if (before === undefined) spr.setTint(this.lighting.tint);
                else this.thaw(spr, () => {
                    if (!hasThawedPose && spr.texture.key === npcAnimKey(def, 'frozen')) this.playNpcLoop(spr, npcAnimKey(def, 'idle'));
                });
            }
        }
    }

    /** Map sprites follow quest flags and inventory changes. */
    private applySpriteRules (): void
    {
        for (const def of this.map?.sprites ?? []) {
            if (!def.showIf && !def.hideIf && !def.hideIfItem) continue;
            const pickedUp = def.hideIfItem !== undefined && gameState.hasItem(def.hideIfItem);
            this.sprites.get(def.name)?.setVisible(!pickedUp && isSpriteShown(def, f => gameState.hasFlag(f)));
        }
    }

    /**
     * The screen-change curtain. `side` is where Ksyusha goes: the curtain's soft edge follows her that way.
     * close=true: the screen is covered by the end; false: it starts covering and sweeps on, uncovering.
     * Lives in camera space above everything; loadLevel() destroys it with the rest of the scene.
     */
    private curtain (side: 'left' | 'right', close: boolean): Promise<void>
    {
        const g = this.add.graphics().setScrollFactor(0).setDepth(CURTAIN_DEPTH);
        const w = GAME_WIDTH, h = GAME_HEIGHT, e = CURTAIN_EDGE;
        const strip = e / CURTAIN_STRIPS;
        // In "rightward" coordinates; a leftward curtain is the mirror image.
        const fill = (x0: number, x1: number, alpha: number) => {
            const a = Math.max(0, Math.min(w, x0)), b = Math.max(0, Math.min(w, x1));
            if (b <= a || alpha <= 0) return;
            g.fillStyle(CURTAIN_COLOR, alpha);
            g.fillRect(side === 'right' ? a : w - b, 0, b - a, h);
        };
        const draw = (p: number) => {
            g.clear();
            if (close) {
                const lead = p * (w + e);   // solid behind, feather fading out ahead of her
                fill(0, lead - e, 1);
                for (let i = 0; i < CURTAIN_STRIPS; i++) fill(lead - e + i * strip, lead - e + (i + 1) * strip, 1 - (i + 0.5) / CURTAIN_STRIPS);
            } else {
                const trail = -e + p * (w + e);   // clear behind, feather fading in, solid ahead
                fill(trail + e, w, 1);
                for (let i = 0; i < CURTAIN_STRIPS; i++) fill(trail + i * strip, trail + (i + 1) * strip, (i + 0.5) / CURTAIN_STRIPS);
            }
        };
        draw(0);
        return new Promise(resolve => {
            this.tweens.addCounter({
                from: 0, to: 1,
                duration: close ? CURTAIN_COVER_MS : CURTAIN_REVEAL_MS,
                ease: close ? 'Sine.easeIn' : 'Sine.easeOut',
                onUpdate: tween => draw(tween.getValue() ?? 0),
                onComplete: () => { if (!close) g.destroy(); resolve(); },
                onStop: () => resolve(),
            });
        });
    }

    /** At an exit she does not stop: she walks on past the edge while the curtain closes. */
    private walkOffScreen (heading: { side: 'left' | 'right'; facing: Facing }): void
    {
        const dx = heading.side === 'left' ? -1 : 1;
        const dy = heading.facing.startsWith('u') ? -0.3 : 0;
        const target = { x: this.pos.x + dx * EXIT_STRIDE_PX, y: this.pos.y + dy * EXIT_STRIDE_PX };
        this.walkTo(target, WALK_SPEED, true).catch(ignoreInterrupt);
    }

    /** On the new screen she walks in from the edge she enters by, if the arrival point is near it. */
    private walkOnScreen (side: 'left' | 'right'): Promise<void>
    {
        const spawn = { ...this.pos };
        const nearEdge = side === 'right' ? spawn.x < ENTRY_EDGE_ZONE : spawn.x > this.map.widthPx - ENTRY_EDGE_ZONE;
        if (!nearEdge || this.screen?.illustration) return Promise.resolve();
        this.pos = { x: spawn.x + (side === 'right' ? -ENTRY_STRIDE_PX : ENTRY_STRIDE_PX), y: spawn.y };
        this.trail = [{ ...this.pos }];
        this.syncSprite();
        return this.walkTo(spawn, WALK_SPEED, true).catch(ignoreInterrupt);
    }

    /** The second background of a screen (e.g. the lit fair): cross-fades in when its flag appears. */
    private applyBackground (): void
    {
        const bg = this.bgImage;
        if (!bg || !this.map) return;
        const key = backgroundFor(this.map, f => gameState.hasFlag(f));
        if (bg.texture.key === key || !this.textures.exists(key) || isPlaceholder(key)) return;
        const next = this.addBackground(key).setAlpha(0);
        this.bgImage = next;
        if (this.fairCounter) {
            const previous = this.fairCounter;
            const counter = this.addFairCounter(key, previous.depth).setAlpha(0);
            this.tweens.add({ targets: counter, alpha: 1, duration: FADE_MS, onComplete: () => previous.destroy() });
        }
        this.tweens.add({ targets: next, alpha: 1, duration: FADE_MS, onComplete: () => bg.destroy() });
    }

    private addFairCounter (background: string, depth: number): GameObjects.Image
    {
        // Тёмная стойка уже нарисована на панораме. Выносим её перед зазывалой.
        const dark = background === 'bg_fair_entrance';
        const counter = this.add.image(0, 0, dark ? background : 'fg_fair_entrance')
            .setOrigin(0, 0).setDepth(depth).setDisplaySize(this.map.widthPx, GAME_HEIGHT);
        if (dark) counter.setCrop(848, 659, 490, 105);
        this.fairCounter = counter;
        return counter;
    }

    /** Thaw: the frost fades to the normal colours in 600 ms with a burst of sparkles, then the animation resumes. */
    private thaw (spr: GameObjects.Sprite, restore?: () => void): void
    {
        const ambient = this.lighting.tint;
        this.tweens.addCounter({
            from: 0, to: 1, duration: THAW_MS,
            onUpdate: tw => {
                const t = tw.getValue() ?? 1;
                const channel = (shift: number) => {
                    const frost = (FROST_TINT >> shift) & 0xff;
                    const light = (ambient >> shift) & 0xff;
                    return Math.round(frost + (light - frost) * t);
                };
                spr.setTint((channel(16) << 16) | (channel(8) << 8) | channel(0));
            },
            onComplete: () => {
                spr.setTint(ambient);
                restore?.();
                spr.anims.resume();
            },
        });
        const top = spr.getTopCenter();
        for (let i = 0; i < 14; i++) {
            const dot = this.add.circle(spr.x + (Math.random() - 0.5) * spr.displayWidth, top.y + Math.random() * spr.displayHeight, 3 + Math.random() * 4, 0xffffff)
                .setDepth(spr.depth + 1);
            this.tweens.add({ targets: dot, y: dot.y - 40 - Math.random() * 60, alpha: 0, duration: THAW_MS + Math.random() * 400, onComplete: () => dot.destroy() });
        }
        this.playSfx('sfx_thaw');
    }

    // --- Phaser lifecycle ---------------------------------------------------

    init (data: LevelSceneData)
    {
        this.pendingStart = data ?? {};
        // A fresh start (new game, Continue, level select) begins with fresh puzzles; goto inside a level keeps them.
        this.screens = new Map();
        this.script = null;
        this.path = [];
        this.walk = null;
        this.bobTweens = [];
        this.bob = { y: 0, angle: 0 };
        this.busy = false;
        this.scriptPhase = false;
        this.talking = 0;
        this.debugGfx = null;
        this.outlineGfx = null;
        this.outlinedSprites.clear();
        this.spitz = null;
        this.spitzFollows = true;
        this.spitzParked = false;
        this.spitzShadow = null;
        this.sprites = new Map();
        this.npcShadows.clear();
        this.movingHotspots.clear();
        this.skipCutscene = null;
        this.actionHotspot = null;
        this.pendingTalk = new Set();
        this.shadowEncounter = null;
        // Сцена — один объект на всю игру: выход в меню из открытой головоломки оставлял камеру «запертой»,
        // и после «Продолжить» она переставала ехать за Ксюшей по панораме.
        this.cameraLocked = false;
        this.itemDragging = false;
        this.touch = null;
        this.walkers.clear();
    }

    create ()
    {
        this.runner = new ScriptRunner(this.revealFirst(this.makeContext()));
        this.input.mouse?.disableContextMenu();
        this.input.on('pointerdown', (p: Input.Pointer) => this.onPointerDown(p));
        this.input.on('pointerup', (p: Input.Pointer) => this.onPointerUp(p));
        this.input.on('pointermove', (p: Input.Pointer) => this.onPointerMove(p));
        this.input.on('gameout', () => {
            this.hoverId = null;
            this.nameTag?.setVisible(false);
        });

        this.offBus.push(
            bus.on('item:drop', ({ itemId, x, y }) => this.onItemDrop(itemId, { x, y })),
            bus.on('highlight:all', () => { this.highlightUntil = this.time.now + HIGHLIGHT_MS; }),
            bus.on('hint:request', () => this.onHintRequest()),
            bus.on('map:travel', ({ level, screen }) => this.onMapTravel(level, screen)),
            bus.on('item:combine', ({ a, b }) => this.onCombine(a, b)),
            bus.on('dialog:line', line => this.presentLine(line)),
            bus.on('clue:new', () => this.onNewClue()),
            bus.on('item:dragging', ({ on }) => { this.itemDragging = on; }),
            bus.on('item:hover', p => this.onItemHover(p)),
        );
        this.events.once('shutdown', () => {
            // Drop everything that belongs to the stopped game: running scripts end at their next step,
            // pending speech and dialogue are released so they cannot resume the stopped script.
            this.levelGeneration++;
            if (this.episode) this.episode.abort();
            else this.stopSpitzWalk();
            this.episode = null;
            for (const release of [...this.pendingTalk]) release();
            this.pendingTalk.clear();
            this.talking = 0;
            this.nameCancel?.();   // a stopped scene must not leave the name screen open
            this.talkCancel?.();
            this.skipCutscene = null;
            this.actionHotspot = null;
            this.busy = false;
            this.scriptPhase = false;
            this.transitioning = false;
            this.musicHeld = false;
            this.musicKey = null;
            this.updateAmbientMotion = undefined;
            this.residentMotion = undefined;
            this.factoryMotion = undefined;
            this.fairMotion = undefined;
            this.squareMotion = undefined;
            this.townLights?.destroy();
            this.townLights = undefined;
            this.dropAmbientBubble();
            this.pendingNpcSpeech.clear();
            this.cancelWalk();
            this.stopBob();
            for (const off of this.offBus) off();
            this.offBus = [];
        });
        if (isDebug()) (window as unknown as { __levelScene?: LevelScene }).__levelScene = this;

        const start = this.pendingStart;
        if (start.script) void this.loadLevel(start.script, start.screen);
    }

    update (_time: number, delta: number)
    {
        if (!this.ksyusha || this.loading) return;
        const hoverBlocked = this.episode ? !this.episodeAcceptsInput : this.isBusy;
        if (this.nameTag?.visible && (hoverBlocked || uiState.mapOpen || uiState.notebookOpen)) {
            this.nameTag.setVisible(false);
        }
        if (!this.cameraLocked && !this.editorMode && this.map.widthPx > GAME_WIDTH) {
            const cam = this.cameras.main;
            cam.scrollX = followScrollX(this.pos.x, cam.scrollX, this.map.widthPx);
        }
        this.updateAmbientMotion?.(delta);
        this.residentMotion?.(delta, this.isBusy || uiState.dialogActive || uiState.mapOpen || uiState.notebookOpen);
        this.factoryMotion?.update(delta);
        this.fairMotion?.update(delta);
        this.squareMotion?.update(delta);
        this.updateAmbient(delta);
        this.followAmbientBubble();
        this.shadowEncounter?.update(delta, this.canCatchShadow());
        for (const advance of this.walkers.values()) advance(this.isBusy || this.touch || this.itemDragging ? 0 : delta);
        if (this.movingHotspots.size) {
            const patrolDelta = this.isBusy || this.touch || this.itemDragging ? 0 : delta;
            for (const advance of this.movingHotspots.values()) advance(patrolDelta);
        }
        const wasWalking = this.path.length > 0;
        const turn = this.walk?.turn;
        if (this.walk && turn) {
            turn.speed = Math.max(0, turn.speed - WALK_SPEED * delta / TURN_SETTLE_MS);
            if (turn.speed === 0) this.walk.turn = undefined;
        } else if (this.path.length > 0) {
            const walk = this.walk;
            const maxSpeed = walk?.maxSpeed ?? WALK_SPEED;
            const motion = this.hasWalkFrames && walk && advanceWalk(walk.speed, walk.remaining, delta, maxSpeed);
            const allowance = motion ? motion.pixels : (maxSpeed * delta) / 1000;
            let budget = allowance;
            while (budget > 0 && this.path.length > 0) {
                const next = this.path[0];
                const dx = next.x - this.pos.x;
                const dy = next.y - this.pos.y;
                const dist = Math.hypot(dx, dy);
                if (dist <= budget + 1e-6) {
                    this.pos = { x: next.x, y: next.y };
                    budget = Math.max(0, budget - dist);
                    this.path.shift();
                    if (this.path.length > 0) this.faceTowards(this.path[0]);
                } else {
                    this.pos = { x: this.pos.x + (dx / dist) * budget, y: this.pos.y + (dy / dist) * budget };
                    budget = 0;
                }
                this.pushTrail();
            }
            if (walk && motion) {
                const traveled = allowance - budget;
                const previousPhase = walk.phase;
                walk.phase += traveled;
                walk.remaining = Math.max(0, walk.remaining - traveled);
                walk.speed = motion.speed;
                if (crossedHeelContact(previousPhase, walk.phase)) this.playFootstep();
            } else {
                this.stepSound(delta);
            }
            if (this.path.length === 0) this.finishWalk();
            this.drawDebug();
        }
        this.syncSprite(delta);
        this.updateSpitz(delta);
        this.updateSnail(delta);
        this.syncShadows();
        if (!this.editorMode && !this.itemDragging && (this.movingHotspots.size || (wasWalking && this.hoverId))) {
            const pointer = this.input.activePointer;
            if (!pointer.wasTouch && this.input.manager.isOver) this.updateHover(this.cameras.main.getWorldPoint(pointer.x, pointer.y));
        }
        this.drawOutlines();
    }

    // --- building -----------------------------------------------------------

    private addBackground (key: string): GameObjects.Image
    {
        const { backgroundOffsetX, widthPx } = this.map;
        const texture = this.textures.get(key);
        // Adding a close-up frame changes Phaser's default frame for this shared texture.
        let frame = '__BASE';
        const source = texture.get(frame);
        if (backgroundOffsetX !== undefined && backgroundOffsetX + widthPx <= source.width && GAME_HEIGHT <= source.height) {
            frame = `view:${backgroundOffsetX}:${widthPx}`;
            if (!texture.has(frame)) texture.add(frame, 0, backgroundOffsetX, 0, widthPx, GAME_HEIGHT);
        }
        return this.add.image(0, 0, key, frame).setOrigin(0, 0).setDepth(-1).setDisplaySize(this.map.background === 'bg_square' ? SQUARE_CORE : widthPx, GAME_HEIGHT);
    }

    private buildScene (bgKey: string)
    {
        const bgMissing = !this.textures.exists(bgKey);
        ensureTexture(this, bgKey, this.map.widthPx, GAME_HEIGHT, this.map.background);
        const shownBg = backgroundFor(this.map, f => gameState.hasFlag(f));
        const startKey = this.textures.exists(shownBg) ? shownBg : bgKey;
        this.bgImage = this.addBackground(startKey);
        if (!bgMissing) this.townLights = buildTownLights(this, bgKey, this.map.widthPx, f => gameState.hasFlag(f));
        const artWidth = bgKey === 'bg_square' ? SQUARE_CORE : this.map.widthPx;
        if (bgMissing) this.drawPlaceholderObjects();
        // The scenery, residents and the two companions share world depth.
        const fgKey = bgKey.replace(/^bg_/, 'fg_');
        if (this.map.backgroundOffsetX === undefined && fgKey !== bgKey && this.textures.exists(fgKey) && !isPlaceholder(fgKey)) {
            for (const part of foregroundParts(fgKey)) {
                if (fgKey === 'fg_fair_entrance') {
                    this.addFairCounter(startKey, part.depth);
                    continue;
                }
                const image = this.add.image(0, 0, fgKey).setOrigin(0, 0).setDepth(part.depth)
                    .setDisplaySize(artWidth, GAME_HEIGHT);
                if (part.bounds) {
                    const [left, top, right, bottom] = part.bounds;
                    const scaleX = image.width / artWidth;
                    const scaleY = image.height / GAME_HEIGHT;
                    image.setCrop(left * scaleX, top * scaleY, (right - left) * scaleX, (bottom - top) * scaleY);
                }
            }
        }
        this.lighting = characterLighting(this.map);
        if (!this.editorMode) this.syncAtmosphere = buildAtmosphere(this, this.map);
        if (!this.editorMode && !bgMissing) this.updateAmbientMotion = buildAmbientMotion(this, this.map, flag => gameState.hasFlag(flag));
        if (!this.editorMode && !bgMissing) this.factoryMotion = buildFactoryMotion(this, this.map, flag => gameState.hasFlag(flag));
        if (!this.editorMode && !bgMissing) this.fairMotion = buildFairMotion(this, this.map, flag => gameState.hasFlag(flag));
        if (!this.editorMode && !bgMissing) this.squareMotion = buildSquareMotion(this, this.map, flag => gameState.hasFlag(flag), flag => gameState.setFlag(flag));
        for (const [index, s] of this.map.sprites.entries()) {
            const idle = npcAnimKey(s, 'idle');
            const idleAnim = this.anims.get(idle);
            const framedNpc = idleAnim ? animOwner(idle) : undefined;
            const key = framedNpc?.key ?? ensureTexture(this, s.texture, SPRITE_PLACEHOLDER_W, SPRITE_PLACEHOLDER_H, s.name);
            // an animation with the same key as the sprite's texture (e.g. `l01b_tik`) plays in a loop: the world lives
            const spr = this.add.sprite(s.pos.x, s.pos.y, key).setOrigin(0.5, framedNpc ? FULL_POSE_ORIGIN_Y : 1).setDepth(s.depthY);
            if (framedNpc && idleAnim && !this.editorMode && !s.frozenUntil && !s.route && s.name !== 'ksyusha_caged') {
                // Разводим фоновые жесты по времени, чтобы жители в одной сцене не двигались в такт.
                spr.play({ key: idle, startFrame: index * 3 % idleAnim.frames.length });
            } else {
                showVisual(spr, framedNpc ? idle : s.texture);
            }
            this.sprites.set(s.name, spr.setScale(s.scale ?? 1));
            if (s.rotation !== undefined) spr.setAngle(s.rotation);
            if (s.flip) spr.setFlipX(true);
            if (this.map.background === 'bg_square') {
                const image = groundSquareProp(this, spr, s.texture);
                if (image) this.npcShadows.set(spr, { image });
            }
            if (framedNpc && s.name === 'snail') {
                spr.on(`animationcomplete-${SNAIL_PUFF}`, () => {
                    if (this.snailSmokeCues.length) this.startSnailPuff(spr);
                    else showVisual(spr, this.snailSpeaking ? SNAIL_TALK : SNAIL_IDLE);
                });
            }
            const workplace = groundWorkplace(this, this.map.background, s.name, spr);
            if (workplace) {
                this.npcShadows.set(spr, { image: workplace });
                continue;
            }
            if (['train_bucket', 'train_feather', 'train_passenger_list', 'train_tea_order'].includes(s.texture)) {
                const paper = s.texture !== 'train_bucket';
                spr.setTint(0xffeccd, 0xfff1dc, 0xe9c5ae, 0xe3c4b8);
                const image = createContactShadow(this, 0x270f25, spr.displayWidth * 1.24, paper ? 22 : 36);
                this.npcShadows.set(spr, { image });
                continue;
            }
            if (!framedNpc && !s.frozenUntil && s.name !== 'vasilisa' && !SUPPORTED_NPCS.has(s.name)) continue;
            spr.setTint(this.lighting.tint);
            // A different depth anchor often means the figure is placed on a prop, as on the tree ladder.
            const contact = this.map.points[`contact_${s.name}`];
            if (SUPPORTED_NPCS.has(s.name) || (!contact && s.depthY !== s.pos.y)) continue;
            const width = contact ? 104 : Math.min(140, Math.max(50, spr.displayHeight * 0.42));
            const image = createContactShadow(this, this.lighting.shadow, width, width * 0.28);
            this.npcShadows.set(spr, { image, contact });
        }
        if (!this.editorMode && !bgMissing) {
            this.residentMotion = buildResidentMotion(this, this.sprites);
            for (const h of this.map.hotspots) {
                if (!h.id.startsWith('lane_')) continue;
                const c = centroid(h.shape);
                const title = getGameData()!.texts.t(`${this.script!.levelId.toLowerCase()}.${h.id}.name`);
                const sign = this.add.text(c.x, c.y, title, {
                    ...canvasLabel, fontSize: '30px', color: '#ffdfa0', backgroundColor: '#301a24dc', padding: { x: 16, y: 7 },
                }).setOrigin(0.5).setDepth(GAME_HEIGHT + 2);
                this.placeholderBoxes.push({ h, objs: [sign] });
            }
        }
        for (const s of this.map.sprites) if (s.route && s.route.length > 1) this.startRoute(s);
        this.walkDirections.clear();
        if (Object.values(FULL_POSES).every(key => this.textures.exists(key))) {
            for (const direction of ['d', 'u', 'l', 'r'] as const) {
                const art = WALK_TEXTURES[direction];
                if (Object.values(art).every(key => this.textures.exists(key))
                    && this.textures.get(art.step).has(String(WALK_FRAME_COUNT - 1))
                    && this.textures.get(art.inbetween).has(String(WALK_FRAME_COUNT - 1))
                    && this.textures.get(art.transition).has(String(WALK_TRANSITION_FRAMES - 1))) {
                    this.walkDirections.add(direction);
                }
            }
        }
        this.hasWalkFrames = this.walkDirections.size > 0;
        this.hasSpitzFrames = this.anims.get(SPITZ_IDLE)?.frames.length === 8
            && Object.values(SPITZ_WALK).every(key => this.textures.exists(key))
            && this.textures.get(SPITZ_WALK.step).has(String(WALK_FRAME_COUNT - 1))
            && this.textures.get(SPITZ_WALK.inbetween).has(String(WALK_FRAME_COUNT - 1))
            && this.textures.get(SPITZ_WALK.transition).has(String(WALK_TRANSITION_FRAMES - 1));
        if (!this.hasWalkFrames) {
            for (const up of [false, true]) {
                for (const pose of POSES) ensureTexture(this, this.ksyushaKey(up, pose), KSYUSHA_W, KSYUSHA_H, characterName('ksyusha'));
            }
        }
        const spawn = this.map.points[`spawn_from_${this.arrivedFrom}`] ?? this.map.points.spawn ?? this.nav.nearestWalkable({ x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 }) ?? { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 };
        this.pos = { x: spawn.x, y: spawn.y };
        this.trail = [{ ...this.pos }];
        this.pose = 'idle';
        this.restingThreeQuarter = false;
        this.idleElapsed = 0;
        this.idleDetailKey = undefined;
        this.ksyushaShadow = createContactShadow(this, this.lighting.shadow);
        const initialTexture = this.hasWalkFrames ? FULL_POSES.d : this.ksyushaKey(false, 'idle');
        this.ksyusha = this.add.sprite(this.pos.x, this.pos.y, initialTexture).setOrigin(0.5, 1)
            .setTint(this.lighting.tint).setVisible(!this.screen?.illustration);
        this.restSpot = undefined;
        this.setFacing('dr');
        this.cameras.main.setBounds(0, 0, this.map.widthPx, GAME_HEIGHT).setScroll(followScrollX(this.pos.x, 0, this.map.widthPx), 0);
        this.outlineGfx = this.add.graphics().setDepth(OUTLINE_DEPTH);
        this.debugGfx = isDebug() ? this.add.graphics().setDepth(DEBUG_DEPTH) : null;
        if (!this.screen?.illustration && gameState.hasFlag('HOME_SPITZ_FREED')) {
            const sp = this.map.points[`spitz_from_${this.arrivedFrom}`] ?? this.map.points.spitz_spawn ?? this.nav.nearestWalkable({ x: this.pos.x - SPITZ_FOLLOW_DIST, y: this.pos.y }) ?? this.pos;
            this.showSpitz(sp);
        }
        this.refreshVisuals();
        if (this.script?.levelId === 'CHAPEL' && this.screenId === 'tower') SpitzEpisode.stageIntro(this);
        this.syncSprite();
        this.syncShadows();
        this.drawDebug();
    }

    /** Without real art: hotspots are drawn as labelled boxes so the level can be played on placeholders. */
    private drawPlaceholderObjects ()
    {
        for (const h of this.map.hotspots) {
            const g = this.add.graphics().setDepth(0);
            g.fillStyle(colorFromKey(h.id), 0.55);
            g.lineStyle(3, 0x000000, 0.6);
            tracePath(g, h.shape, true);
            g.fillPath();
            g.strokePath();
            const c = centroid(h.shape);
            const label = this.add.text(c.x, c.y, h.id, { fontFamily: 'sans-serif', fontSize: '24px', color: '#ffffff', stroke: '#000000', strokeThickness: 4 })
                .setOrigin(0.5).setDepth(0);
            this.placeholderBoxes.push({ h, objs: [g, label] });
        }
    }

    private loadFiles (queue: (l: Phaser.Loader.LoaderPlugin) => void): Promise<void>
    {
        return new Promise(resolve => {
            queue(this.load);
            if (this.load.list.size === 0) { resolve(); return; }
            const onError = (file: { key: string; src?: string }) => {
                console.warn(`[LevelScene] failed to load "${file.key}" (${file.src ?? ''}), using placeholder`);
            };
            this.load.on('loaderror', onError);
            this.load.once('complete', () => { this.load.off('loaderror', onError); resolve(); });
            this.load.start();
        });
    }

    // --- input --------------------------------------------------------------

    private onPointerDown (p: Input.Pointer)
    {
        if (this.editorMode) return;
        if (this.skipCutscene) { this.skipCutscene(); return; }   // any click skips a cutscene
        if (this.loading || !this.map || this.screen?.illustration) return;
        this.resetIdle();
        const pt = this.cameras.main.getWorldPoint(p.x, p.y);
        if (p.rightButtonDown()) { this.inspectAt(pt); return; }
        if (p.wasTouch) {
            // Touch (classifyPress): tap = primary action on release, long press = inspect, a moved finger = nothing.
            this.touch?.timer.remove();
            const timer = this.time.delayedCall(LONG_PRESS_MS, () => {
                const t = this.touch;
                this.touch = null;
                if (t && !t.dragged) this.inspectAt(t.pt, true);
            });
            this.touch = { pt, screenPt: { x: p.x, y: p.y }, t0: this.time.now, dragged: false, timer };
            return;
        }
        if (!this.catchShadow(pt)) this.primaryAt(pt);
    }

    /** Минимальная зона касания (44 CSS px) в единицах игры. */
    private get touchSize (): number
    {
        return MIN_TOUCH_CSS * (this.scale.displayScale.x || 1);
    }

    /** Finger movement in CSS pixels since it touched down. */
    private movedCss (p: Input.Pointer, from: Vec2): number
    {
        const scale = this.scale.displayScale.x || 1;   // game px per CSS px
        return Math.hypot(p.x - from.x, p.y - from.y) / scale;
    }

    private onPointerUp (p: Input.Pointer)
    {
        if (this.editorMode) return;
        const t = this.touch;
        if (!t) return;
        t.timer.remove();
        this.touch = null;
        const action = releaseAction(this.time.now - t.t0, t.dragged ? Infinity : this.movedCss(p, t.screenPt), p.wasCanceled);
        if (action === 'inspect') { this.inspectAt(t.pt, true); return; }   // released before the long-press timer ticked
        if (action !== 'use') return;   // cancelled touch or drag (scroll gesture) never uses a hotspot
        if (this.catchShadow(t.pt)) return;
        const h = this.episode ? this.episode.hotspotAt(t.pt, this.touchSize) : this.spitzAt(t.pt) ? null : this.hotspotAt(t.pt, true, true);
        if (h) this.tapFlash = { id: h.id, until: this.time.now + 400 };   // phones: the first tap briefly outlines it
        this.primaryAt(t.pt, true);
    }

    private canCatchShadow (): boolean
    {
        return !this.isBusy && !this.cameraLocked && !this.itemDragging && !uiState.mapOpen && !uiState.notebookOpen;
    }

    private catchShadow (point: Vec2): boolean
    {
        if (!this.canCatchShadow()) return false;
        const flag = this.shadowEncounter?.catchAt(point);
        if (!flag) return false;
        this.shadowEncounter = null;
        gameState.setFlag(flag);
        uiState.notebookNew = true;
        this.checkpoint();
        this.playSfx('sfx_gallery_star', 0.55);
        const speaker = this.spitz?.visible ? this.spitz : this.ksyusha;
        ghostCaughtFlair(this, speaker, this.headTopOf(speaker), CAPTION_DEPTH - 1);
        const text = getGameData()?.texts.t(speaker === this.spitz ? 'shadow.caught' : 'shadow.caught.ksyusha');
        if (text) this.sayInPassing(speaker, text);
        return true;
    }

    private onPointerMove (p: Input.Pointer)
    {
        if (this.editorMode) return;
        if (this.touch && !this.touch.dragged && this.movedCss(p, this.touch.screenPt) > DRAG_THRESHOLD_PX) {
            this.touch.dragged = true;   // a drag/scroll gesture: no use, no inspect
            this.touch.timer.remove();
        }
        if (p.wasTouch || !this.map || this.itemDragging) return;
        this.updateHover(this.cameras.main.getWorldPoint(p.x, p.y));
    }

    /** Предмет из инвентаря тащат над сценой: подсветка и имя цели, как при наведении мыши (и на телефоне). */
    private onItemHover (p: Vec2 | null): void
    {
        if (!this.map || this.editorMode) return;
        if (!p) {
            this.hoverId = null;
            this.nameTag?.setVisible(false);
            return;
        }
        const w = this.cameras.main.getWorldPoint(p.x, p.y);
        this.updateHover({ x: w.x, y: w.y }, ITEM_GHOST_HALF);
    }

    /** `tagLift` — насколько поднять подпись имени (над иконкой тащимого предмета). */
    private updateHover (pt: Vec2, tagLift = 0)
    {
        const episodeInput = this.episodeAcceptsInput;
        this.spitzHovered = !this.episode && !this.isBusy && this.spitzAt(pt);
        const h = this.episode ? (episodeInput ? this.episode.hotspotAt(pt) : null)
            : this.isBusy || this.spitzHovered ? null : this.hotspotAt(pt, tagLift === 0, tagLift > 0 && isTouchDevice());
        const id = h?.id ?? null;
        if (id !== this.hoverId) this.hoverId = id;
        const canWalk = (episodeInput || !this.isBusy) && this.nav.isWalkable(pt);
        const kind = this.spitzHovered ? 'talk' : h ? (this.episode ? h.cursor : this.cursorFor(h)) : canWalk ? 'walk' : 'default';
        const isExit = !this.episode && (kind === 'exit' || kind === 'exit-left');
        this.showNameTag(h, { x: pt.x, y: pt.y - tagLift }, isExit && tagLift === 0);
        if (kind !== this.cursorKind) {
            this.cursorKind = kind;
            bus.emit('cursor', { kind });
        }
    }

    /** Подпись места назначения или имени объекта у курсора. */
    private showNameTag (h: HotspotDef | null, pt: Vec2, isExit: boolean): void
    {
        const tb = getGameData()?.texts;
        if (!h || !tb) { this.nameTag?.setVisible(false); return; }
        const key = `${(this.script?.levelId ?? 'HOME').toLowerCase()}.${h.id}.name`;
        const name = (isExit ? this.exitName(this.scriptFor(h)) : undefined) ?? (tb.has(key) ? tb.t(key) : undefined);
        if (!name) { this.nameTag?.setVisible(false); return; }
        if (!this.nameTag?.active) {
            this.nameTag = this.add.text(0, 0, '', {
                ...canvasLabel, fontSize: '34px', backgroundColor: '#301a24ed', padding: { x: 16, y: 8 },
            }).setOrigin(0.5, 1).setDepth(CAPTION_DEPTH);
        }
        this.nameTag.setText(name);
        const view = this.cameras.main.worldView;
        const halfWidth = this.nameTag.width / 2;
        const x = Math.max(view.left + halfWidth + 8, Math.min(pt.x, view.right - halfWidth - 8));
        const y = pt.y - 24 - this.nameTag.height >= view.top ? pt.y - 24 : pt.y + 24 + this.nameTag.height;
        this.nameTag.setPosition(x, y).setVisible(true);
    }

    /** Раз в 250 мс: ближайший житель в радиусе бросает реплику мимоходом — по одной за раз. */
    private updateAmbient (delta: number): void
    {
        if (this.editorMode || this.ambientBlocked()) return;
        this.ambientElapsed += delta;
        if (this.ambientElapsed < 250) return;
        this.ambientElapsed = 0;
        const tb = getGameData()?.texts;
        if (!tb || !this.map) return;
        if (this.ambientBubble || this.time.now < this.ambientNextAt) return;
        if (this.sayBanter()) return;
        const npcs = this.map.sprites
            .filter(d => d.ambient && this.sprites.get(d.name)?.visible && !this.frozen.get(d.name))
            .map(d => { const s = this.sprites.get(d.name)!; return { name: d.name, x: s.x, y: s.y, ambient: d.ambient }; });
        const keysOf = (base: string): string[] => {
            const keys: string[] = [];
            // В полночь житель бормочет праздничное, если такие строки есть.
            const prefix = gameState.hasFlag('MIDNIGHT') && tb.has(`${base}.midnight.1`) ? `${base}.midnight` : base;
            for (let i = 1; tb.has(`${prefix}.${i}`); i++) keys.push(`${prefix}.${i}`);
            return keys;
        };
        const pick = pickAmbient(npcs, this.pos, this.ambientSaid, keysOf);
        if (!pick) return;
        this.ambientSaid.add(pick.name);
        this.showAmbientLine(pick.name, pick.key, 2500);
    }

    /** Следующая реплика разговора пары; звучит, только когда все собеседники в кадре. */
    private sayBanter (): boolean
    {
        const lines = this.screen?.banter?.find(b => gameState.hasFlag(b.when))?.lines;
        const line = lines?.[this.banterSaid];
        if (!lines || !line) return false;
        const { left, right } = this.cameras.main.worldView;
        const together = lines.every(([name]) => {
            const spr = this.sprites.get(name);
            return spr?.visible === true && spr.x > left && spr.x < right;
        });
        if (!together) return false;
        this.banterSaid++;
        this.showAmbientLine(line[0], line[1], 3200);
        return true;
    }

    private showAmbientLine (name: string, key: string, ms: number): void
    {
        const def = this.map.sprites.find(d => d.name === name)!;
        const spr = this.sprites.get(name)!;
        const text = this.ambientText(getGameData()?.texts.t(key) ?? key);
        this.ambientBubble = { text, name, until: this.time.now + ms, restorePose: this.animateAmbientLine(def, spr) };
        this.followAmbientBubble();
    }

    /** Реплика мимоходом: золотые буквы с обводкой, без плашки. */
    private ambientText (line: string): GameObjects.Text
    {
        return this.add.text(0, 0, line, {
            fontFamily: UI_FONT, fontSize: '36px', color: UI_GOLD,
            stroke: '#211421', strokeThickness: 6, padding: { x: 8, y: 6 },
            lineSpacing: 4, wordWrap: { width: 540 }, align: 'center',
        }).setOrigin(0.5, 1).setDepth(CAPTION_DEPTH);
    }

    /** Реплика героя (шпица или Ксюши) в стиле реплик мимоходом: едет над макушкой, сбивает текущую. */
    private sayInPassing (sprite: GameObjects.Sprite, line: string, ms = 2500): void
    {
        this.dropAmbientBubble();
        this.ambientBubble = { text: this.ambientText(line), name: `hero:${sprite.name}`, until: this.time.now + ms, sprite };
        this.followAmbientBubble();
    }

    private ambientBlocked (): boolean
    {
        return this.isBusy || this.cameraLocked || uiState.mapOpen || uiState.notebookOpen || uiState.dialogActive;
    }

    private animateAmbientLine (def: SpriteDef, spr: GameObjects.Sprite): (() => void) | undefined
    {
        // Сонная реплика Совы не должна запускать её пробуждение с раскрытым крылом.
        if (this.holdsFairProp(def) || def.anim === 'owl_sleep' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const idle = npcAnimKey(def, 'idle');
        const talk = npcAnimKey(def, 'talk');
        const current = spr.anims.currentAnim?.key;
        // Отдельный жест, например выдох Улитки, должен закончиться своим ходом.
        if (!spr.anims.isPlaying || (current !== idle && current !== npcAnimKey(def, 'walk')) || !this.anims.exists(talk)
            || npcGestureInProgress(def, spr.anims.currentFrame?.textureFrame)) return;
        this.playNpcLoop(spr, talk, def);
        return () => {
            if (spr.active && !this.frozen.get(def.name) && spr.anims.currentAnim?.key === talk) this.playNpcLoop(spr, idle, def);
        };
    }

    /** Каждый кадр: облачко над макушкой своего жителя и целиком в кадре; по истечении — убрать. */
    private followAmbientBubble (): void
    {
        const b = this.ambientBubble;
        if (!b) return;
        const spr = b.sprite ?? this.sprites.get(b.name);
        if (!b.text.active || !spr?.active || !spr.visible || this.frozen.get(b.name)
            || this.time.now >= b.until || this.ambientBlocked()) {
            this.dropAmbientBubble();
            this.ambientNextAt = this.time.now + 600;
            return;
        }
        const cam = this.cameras.main;
        const at = placeBubble(spr.x, this.headTopOf(spr), { width: b.text.width, height: b.text.height },
            { x: cam.scrollX, y: cam.scrollY, width: cam.width, height: cam.height });
        b.text.setPosition(Math.round(at.x), Math.round(at.y));
    }

    private dropAmbientBubble (): void
    {
        const bubble = this.ambientBubble;
        this.ambientBubble = null;
        if (!bubble) return;
        bubble.text.destroy();
        bubble.restorePose?.();
    }

    /** Мировая Y макушки: верх непрозрачных пикселей текущего кадра, а не край листа с пустотой. */
    private headTopOf (spr: GameObjects.Sprite): number
    {
        const frame = spr.frame;
        const cacheKey = `${spr.texture.key}|${frame.name}`;
        let share = this.opaqueTopCache.get(cacheKey);
        if (share === undefined) {
            share = opaqueTopShare(frame);
            this.opaqueTopCache.set(cacheKey, share);
        }
        const top = spr.y - spr.originY * spr.displayHeight;
        return top + share * spr.displayHeight;
    }

    /** Новая улика: шпиц принюхивается и вскидывается «!». */
    private onNewClue (): void
    {
        if (!this.spitz?.visible) return;
        void this.playSpitzAction(this.spitz, 'sniff');
        this.clueMark(this.spitz.x, this.headTopOf(this.spitz));
    }

    /** Золотой «!» в стиле подписей игры: выскакивает с пружинкой, чуть всплывает и тает. */
    private clueMark (x: number, y: number): void
    {
        const mark = this.add.text(x, y, '!', {
            fontFamily: UI_FONT, fontSize: '112px', fontStyle: 'bold', color: UI_GOLD,
            stroke: '#211421', strokeThickness: 14, padding: { x: 14, y: 10 },
        }).setOrigin(0.5, 1).setDepth(CAPTION_DEPTH).setScale(0.2).setAngle(-12).setAlpha(0);
        mark.setShadow(0, 6, '#211421', 0, true, true);
        this.tweens.add({ targets: mark, scale: 1, angle: 0, alpha: 1, duration: 260, ease: 'Back.easeOut' });
        this.tweens.add({
            targets: mark, y: y - 24, alpha: 0, delay: 750, duration: 350, ease: 'Sine.easeIn',
            onComplete: () => mark.destroy(),
        });
    }

    /** Hotspots whose current use leads to another screen show the exit cursor. */
    private cursorFor (h: HotspotDef): SceneCursor
    {
        const direction = this.exitDirection(h);
        if (direction) return direction === 'left' ? 'exit-left' : 'exit';
        return h.cursor === 'exit' ? 'eye' : h.cursor;
    }

    private exitName (script: HotspotScript | undefined): string | undefined
    {
        const target = script?.exitTarget?.(gameState);
        const texts = getGameData()?.texts;
        if (!target || !texts) return undefined;
        if (gameState.holidayWalk && !holidayDestination(target.district, target.screen)) return texts.t('holiday.label');
        const districtKey = `map.${target.district}`;
        const screenKey = `${districtKey}.${target.screen}`;
        return texts.t(target.screen && texts.has(screenKey) ? screenKey : districtKey);
    }

    private exitDirection (h: HotspotDef): 'left' | 'right' | null
    {
        if (this.episode) return null;
        const steps = useSteps(this.script?.levelId ?? 'HOME', h.id, this.scriptFor(h), gameState);
        return leadsAway(steps, gameState) ? exitSide(h, this.pos.x) : null;
    }

    private hotspotAt (pt: Vec2, includeNearbyExits = false, touch = false): HotspotDef | null
    {
        const { hotspots } = this.map;
        const has = (flag: FlagId) => gameState.hasFlag(flag);
        const exact = hitTestHotspots(hotspots, pt, has, (candidate, current) => {
            if (!this.movingHotspots.has(candidate.id) && !this.movingHotspots.has(current.id)) return false;
            const front = this.sprites.get(candidate.id);
            const back = this.sprites.get(current.id);
            return !!front?.visible && !!back?.visible && front.depth > back.depth;
        });
        if (exact) return exact;
        const nearby = touch ? hitTestTouch(hotspots, pt, this.touchSize, has) : null;
        if (nearby || !includeNearbyExits) return nearby;
        return hitTestNearbyExits(hotspots, pt, h =>
            isHotspotActive(h, has) && !!this.scriptFor(h)?.exitTarget && this.exitDirection(h) !== null);
    }

    get episodeAcceptsInput (): boolean
    {
        return !!this.episode && !this.episode.isInputBusy && !this.loading && !this.transitioning && this.talking === 0;
    }

    private primaryAt (pt: Vec2, touch = false)
    {
        // Эпизод за шпица идёт внутри скрипта (scriptPhase), поэтому перехватываем клик раньше общих блокировок.
        if (this.episode) { if (this.episodeAcceptsInput) void this.episode.onClick(pt, touch ? this.touchSize : 0); return; }
        if (this.scriptPhase || this.talking > 0 || this.loading || this.transitioning) return;
        if (!this.busy && this.spitzAt(pt)) {
            void this.runScript([{ openTalk: 'spitz' }]);
            return;
        }
        const h = this.hotspotAt(pt, true, touch);
        if (h) {
            if (this.busy) return;   // already acting on a hotspot: ignore repeated clicks
            void this.interact(h, { kind: 'use' });
            return;
        }
        // Floor: walk there (interrupts walking to a hotspot).
        this.walkTo(pt).catch(ignoreInterrupt);
    }

    private inspectAt (pt: Vec2, touch = false)
    {
        if (this.episode) { if (this.episodeAcceptsInput) void this.episode.onInspect(pt, touch ? this.touchSize : 0); return; }
        if (this.busy || this.scriptPhase || this.talking > 0 || this.loading || this.transitioning) return;
        const h = this.hotspotAt(pt, false, touch);
        if (h) void this.interact(h, { kind: 'inspect' });
    }

    /** Inventory item dropped on another one: v2 has no combining, every pair "does not combine". */
    private onCombine (a: ItemId, b: ItemId)
    {
        if (this.isBusy || !gameState.hasItem(a) || !gameState.hasItem(b)) return;
        void this.runScript([{ say: 'ksyusha', key: 'common.cantCombine' }]);
    }

    private onItemDrop (itemId: ItemId, screenPt: Vec2)
    {
        // Vue отдаёт экранные координаты игры (0..1920): на панораме переводим их в мировые с учётом прокрутки камеры.
        const world = this.cameras.main.getWorldPoint(screenPt.x, screenPt.y);
        const pt = { x: world.x, y: world.y };
        if (this.isBusy || !this.map) return;
        const h = this.hotspotAt(pt, false, isTouchDevice());
        if (!h) return;   // dropped on empty space: the item simply stays in its slot
        void this.interact(h, { kind: 'item', itemId });
    }

    // --- actions ------------------------------------------------------------

    private scriptFor (h: HotspotDef): HotspotScript | undefined
    {
        return this.screen ? this.runner.pickScript(this.screen.hotspots, h.id) : undefined;
    }

    private pickWrongKey (): string
    {
        const tb = getGameData()?.texts;
        const key = tb ? tb.randomVariant('common.wrongItem', Math.random, this.lastWrongKey).key : 'common.wrongItem.1';
        this.lastWrongKey = key;
        this.playSfx('sfx_nope');
        return key;
    }

    /** Личные реакции: житель — спрайт с тем же именем, что у хотспота (неживые объекты без `react`). */
    private reactFor (h: HotspotDef): { speaker: SpeakerId; has: (key: string) => boolean } | undefined
    {
        const tb = getGameData()?.texts;
        const def = this.map.sprites.find(d => (d.name === h.id || d.speaker === h.id) && this.sprites.get(d.name)?.visible);
        if (!tb || !def) return undefined;
        return { speaker: def.speaker ?? (def.name as SpeakerId), has: k => tb.has(k) };
    }

    private async interact (h: HotspotDef, a: { kind: 'use' } | { kind: 'inspect' } | { kind: 'item'; itemId: ItemId })
    {
        if (this.busy) return;
        this.busy = true;
        this.actionHotspot = h;
        const gen = this.levelGeneration;
        try {
            const s = this.scriptFor(h);
            const lvlId = this.script?.levelId ?? 'HOME';
            // An exit is walked through, not handled: no reaching pose, and the screen change gets the walk-out.
            const exitWay = a.kind === 'use' ? this.exitDirection(h) : null;
            this.exitHeading = exitWay ? { side: exitWay, facing: h.facing } : null;
            if (a.kind !== 'inspect') {
                try {
                    await this.walkTo(h.approach);
                } catch (e) {
                    if (e instanceof WalkInterruptedError) return;
                    throw e;
                }
                if (gen !== this.levelGeneration) return;
                this.setFacing(h.facing);
                if (exitWay) this.setFacing(exitWay === 'left' ? (h.facing.startsWith('u') ? 'ul' : 'dl') : (h.facing.startsWith('u') ? 'ur' : 'dr'));
                // Осмотр: дома, на улице у дома и в Часовне внизу Ксюша просто смотрит (без жеста), в остальных местах — через лупу.
                const look = a.kind === 'use' && h.cursor === 'eye';
                const plainLook = look && !needsLoupe(lvlId, this.screenId);
                const lookWithLoupe = look && !plainLook
                    && gameState.hasFlag('TOWER_LOUPE_GOT') && this.hasWalkFrames && this.textures.exists(LOUPE_POSE);
                if (!plainLook && !exitWay) await (lookWithLoupe ? this.showPose('loupe', LOUPE_POSE_MS) : this.showPose('use', USE_POSE_MS));
                if (gen !== this.levelGeneration) return;
            }
            const steps = a.kind === 'inspect' ? inspectSteps(lvlId, h.id, s, gameState, this.screenId)
                : a.kind === 'use' ? useSteps(lvlId, h.id, s, gameState, this.screenId)
                    : itemSteps(s, a.itemId, () => this.pickWrongKey(), this.reactFor(h));
            await this.runScript(steps);
        } finally {
            this.exitHeading = null;
            if (gen === this.levelGeneration) { this.busy = false; this.actionHotspot = null; }
        }
    }

    /** Runs script steps with input locked. */
    /** What the city map needs to know: it opens only when nothing is going on (cityAccess.canOpenMap). */
    get mapStatus (): { busy: boolean; cutscene: boolean; talking: boolean; playingAsSpitz: boolean }
    {
        return { busy: this.busy || this.scriptPhase || this.loading || this.isWalking, cutscene: this.skipCutscene !== null, talking: this.talking > 0, playingAsSpitz: this.episode !== null };
    }

    private onMapTravel (level: LevelId, screen?: string): void
    {
        if (!canOpenMap({ mapUnlocked: gameState.hasFlag('SQUARE_REACHED'), ...this.mapStatus })) return;
        const status = travelStatus(gameState, level, screen);
        if (status === 'hidden') return;
        if (status === 'held') {
            void this.runScript([{ say: 'ksyusha', key: 'factory.to_square.blocked' }]);
            return;
        }
        void this.runScript([{ goto: { level, screen } }]);
    }

    async runScript (steps: Step[]): Promise<void>
    {
        const life = { gen: this.levelGeneration };
        this.scriptLives.push(life);
        this.scriptPhase = true;
        try {
            await this.runner.run(steps, () => life.gen === this.levelGeneration);
        } catch (e) {
            if (!(e instanceof ScriptAbortedError)) console.error('[LevelScene] script failed', e);
        } finally {
            this.scriptLives.splice(this.scriptLives.indexOf(life), 1);
            if (life.gen === this.levelGeneration) this.scriptPhase = false;
        }
    }

    private showPose (pose: Pose, ms: number): Promise<void>
    {
        this.pose = pose;
        this.applyTexture();
        return new Promise(resolve => this.time.delayedCall(ms, () => {
            this.pose = 'idle';
            this.applyTexture();
            resolve();
        }));
    }

    // --- script context -----------------------------------------------------

    private makeContext (): ScriptContext
    {
        return {
            state: gameState,
            say: (speaker, key, mood) => this.say(speaker, key, mood),
            dialog: id => this.dialog(id),
            anim: async name => {
                const fn = getAnim(name);
                if (!fn) { console.warn(`[LevelScene] unknown anim "${name}"`); return; }
                await fn(this);
                this.refreshVisuals();
            },
            sfx: (name, pan) => this.playSfx(name, 1, pan),
            walkTo: async point => {
                const p = this.map.points[point];
                if (!p) { console.warn(`[LevelScene] unknown point "${point}"`); return; }
                await this.walkTo(p);
            },
            walkToXY: p => this.walkTo(p),
            face: dir => this.setFacing(dir),
            openPuzzle: id => this.openPuzzle(id),
            goto: async (level, screen) => {
                if (gameState.holidayWalk && !holidayDestination(level, screen)) {
                    this.exitHeading = null;
                    return this.say('ksyusha', 'holiday.closed');
                }
                const next = LevelScene.resolveLevel(level);
                if (!next) { console.warn(`[LevelScene] level ${level} is not available`); return; }
                // The script that asked for the move goes on after it (e.g. a thaw scene on the new screen);
                // other scripts of the old screen end at their next step.
                const life = this.scriptLives.at(-1);
                const heading = this.exitHeading;
                this.exitHeading = null;
                const side = heading?.side ?? 'right';
                // Экран уже закрыт (ролик при входе, затем сразу переход дальше): шторку второй раз не задёргиваем.
                const alreadyCovered = this.pendingReveal !== null;
                this.pendingReveal = null;
                if (!alreadyCovered) {
                    if (heading) this.walkOffScreen(heading);
                    await this.curtain(side, true);
                    await this.fade(true, 1);   // hold the black while the old screen is torn down and the new one loads
                }
                const onEnter = next.screens[screen ?? next.firstScreen].onEnter;
                this.musicHeld = !!(life && onEnter?.length);
                await this.loadLevel(next, screen, true);
                if (life) { life.gen = this.levelGeneration; this.scriptPhase = true; }
                let revealing: Promise<void> | null = null;
                const reveal = (): Promise<void> => revealing ??= (async () => {
                    this.releaseMusic();
                    const walkIn = heading ? this.walkOnScreen(side) : Promise.resolve();
                    const opening = this.curtain(side, false);
                    this.cameras.main.resetFX();
                    await Promise.all([opening, walkIn]);
                })();
                // Шторка откроется перед первым видимым шагом onEnter. Ролик при входе идёт ещё на тёмном экране:
                // игрок не видит новую локацию до катсцены (`revealFirst`, `playCutscene`).
                if (life && onEnter) {
                    this.pendingReveal = reveal;
                    try {
                        await this.runner.run(onEnter, () => life.gen === this.levelGeneration);
                    } catch (e) {
                        this.musicHeld = false;
                        this.cameras.main.resetFX();   // сцену остановили посреди входа: не оставлять экран чёрным
                        throw e;
                    } finally {
                        if (this.pendingReveal === reveal) this.pendingReveal = null;
                        else if (!revealing) revealing = Promise.resolve();   // onEnter ушёл на другой экран, он откроется сам
                    }
                }
                await reveal();
            },
            cutscene: name => this.playCutscene(name),
            wrongItem: () => this.say('ksyusha', this.pickWrongKey()),
            highlight: (name, mode, until) => this.activeHighlights.add(name, mode, until),
            unhighlight: name => this.activeHighlights.remove(name),
            wait: ms => new Promise(resolve => this.time.delayedCall(ms, resolve)),
            checkpoint: () => this.checkpoint(),
            chooseName: () => this.chooseName(),
            notebookArrive: () => this.talk(done => bus.on('notebook:arrived', done), () => bus.emit('notebook:arrive')),
            note: id => this.note(id),
            openTalk: id => this.openTalk(id),
            progress: () => {
                this.hints?.notifyProgress();
                this.refreshVisuals();
                this.updateMusic();
            },
        };
    }

    /** Музыке нового экрана пора: шторка открывается или уже идёт ролик (под ним тема сменится неслышно). */
    private releaseMusic (): void
    {
        if (!this.musicHeld) return;
        this.musicHeld = false;
        this.updateMusic();
    }

    /** Открыть шторку нового экрана, если она ещё закрыта. */
    private async flushReveal (): Promise<void>
    {
        const reveal = this.pendingReveal;
        this.pendingReveal = null;
        if (reveal) await reveal();
    }

    /** Всё, что игрок видит или с чем играет, сначала открывает шторку нового экрана. Флаги, звук и переходы — нет. */
    private revealFirst (ctx: ScriptContext): ScriptContext
    {
        const visible = ['say', 'dialog', 'anim', 'walkTo', 'walkToXY', 'openPuzzle', 'wait', 'chooseName',
            'notebookArrive', 'note', 'openTalk', 'wrongItem'] as const;
        const wrapped: Record<string, unknown> = { ...ctx };
        for (const key of visible) {
            const fn = ctx[key] as ((...args: unknown[]) => Promise<unknown>) | undefined;
            // Без закрытой шторки — вызов как есть, синхронно (подписки на события не должны запаздывать).
            if (fn) wrapped[key] = (...args: unknown[]) => this.pendingReveal
                ? this.flushReveal().then(() => fn(...args))
                : fn(...args);
        }
        return wrapped as unknown as ScriptContext;
    }

    /**
     * Экран выбора имени шпица. Если имя уже выбрано (загрузка сохранения), экран не открывается,
     * имя только восстанавливается в текстах. «Марат» не выбирается: шпиц говорит реплику, экран остаётся.
     */
    /** Меню разговоров: ждёт, пока игрок нажмёт «Ладно, пока». Сцена остановилась — меню закрывается само. */
    async openTalk (talkId: string): Promise<TalkResult>
    {
        const def = getGameData()?.talks[talkId];
        if (def?.idle && !availableTopics(def, talkId, gameState).length) {
            await this.say(def.speaker, def.idle);
            return 'idle';
        }
        const generation = this.levelGeneration;
        const { hint, evidence } = await new Promise<{ hint?: boolean; evidence?: boolean }>(resolve => {
            const finish = (result: { hint?: boolean; evidence?: boolean }) => { this.talkCancel = null; off(); resolve(result); };
            const off = bus.on('talk:close', finish);
            this.talkCancel = () => { finish({}); bus.emit('talk:close', {}); };
            bus.emit('talk:open', { talkId });
        });
        if (generation !== this.levelGeneration) return;
        if (hint) await this.sayNextHint();
        if (evidence) return 'evidence';
    }

    /** Клик по шпице-напарнику открывает меню разговоров. */
    private spitzAt (pt: Vec2): boolean
    {
        const spitz = this.talkableSpitz();
        if (!spitz || spitz.alpha === 0) return false;
        const bounds = spitz.getBounds();
        if (!bounds.contains(pt.x, pt.y)) return false;
        const column = Math.floor((pt.x - bounds.left) / spitz.scaleX);
        const row = Math.floor((pt.y - bounds.top) / spitz.scaleY);
        const xInFrame = spitz.flipX ? spitz.width - 1 - column : column;
        if ((pixelAlpha(this.textures, xInFrame, row, spitz.texture.key, spitz.frame.name) ?? 0) <= 24) return false;
        if (this.map.backgroundOffsetX !== undefined) return true;
        const key = this.map.background.replace(/^bg_/, 'fg_');
        if (key === this.map.background || !this.textures.exists(key) || isPlaceholder(key)) return true;
        const inFront = foregroundParts(key).some(part => isInFrontOfPoint(part, pt, spitz.depth));
        if (!inFront) return true;
        const frame = this.textures.getFrame(key);
        const x = Math.floor(pt.x * frame.width / (key === 'fg_square' ? SQUARE_CORE : this.map.widthPx));
        const y = Math.floor(pt.y * frame.height / GAME_HEIGHT);
        return (pixelAlpha(this.textures, x, y, key) ?? 0) < 128;
    }

    private talkableSpitz (): GameObjects.Sprite | null
    {
        const sp = this.spitz;
        return sp?.visible && gameState.hasFlag('HOME_SPITZ_FREED') && getGameData()?.talks.spitz ? sp : null;
    }

    async chooseName (): Promise<void>
    {
        const texts = getGameData()?.texts;
        if (gameState.spitzName === null) {
            await new Promise<void>(resolve => {
                const finish = () => { this.nameCancel = null; off(); resolve(); };
                const off = bus.on('name:pick', ({ option }) => {
                    if (option === 3 || applyNameChoice(gameState, option) === 'locked') {
                        void this.say('spitz', 'name.locked');
                        return;
                    }
                    if (texts) applySpitzName(gameState, texts);
                    this.hints?.notifyProgress();
                    finish();
                    bus.emit('name:done', { option });
                });
                this.nameCancel = () => { finish(); bus.emit('name:done', { option: 1 }); };
                bus.emit('name:open');
            });
        }
        if (texts) applySpitzName(gameState, texts);
    }

    say (speaker: SpeakerId, key: string, mood?: MoodId): Promise<void>
    {
        return this.talk(null, onDone => bus.emit('say', { speaker, textKey: key, mood, onDone }));
    }

    private playNpcLoop (sprite: GameObjects.Sprite, key: string, def?: SpriteDef): void
    {
        const current = sprite.anims.currentAnim?.key;
        if (def && hasMatchedNpcLoops(def) && sprite.anims.isPlaying && current !== key
            && (current === npcAnimKey(def, 'idle') || current === npcAnimKey(def, 'talk'))) {
            const frame = sprite.anims.currentFrame?.textureFrame;
            const startFrame = this.anims.get(key)?.frames.findIndex(f => f.textureFrame === frame) ?? -1;
            if (startFrame >= 0) {
                sprite.play({ key, startFrame });
                return;
            }
        }
        showVisual(sprite, key);
    }

    private holdsFairProp (def: SpriteDef): boolean
    {
        return this.script?.levelId === 'FAIR' && this.screenId === 'entrance' && (def.name === 'nika' || def.name === 'vendor');
    }

    private presentLine (line: GameEvents['dialog:line']): void
    {
        if (!this.ksyusha?.active || this.loading) return;
        for (const [sprite, startSpeech] of this.pendingNpcSpeech) sprite.off('animationupdate', startSpeech);
        this.pendingNpcSpeech.clear();
        if (line) this.dropAmbientBubble();
        const speakingNames = new Set(line?.speaker
            ? spritesForSpeaker(this.map.sprites, line.speaker, n => this.sprites.get(n)?.visible === true).map(d => d.name)
            : []);
        this.snailSpeaking = speakingNames.has('snail');
        this.snailPuffedThisLine = false;
        this.snailIdleElapsed = 0;
        if (line) this.nameTag?.setVisible(false);
        const snailCue = this.snailSpeaking && line ? smokeForSnailLine(line.textKey) : undefined;
        if (line?.speaker === 'spitz' && this.spitz?.visible) void this.playSpitzAction(this.spitz, 'bark');
        for (const def of this.map.sprites) {
            const sprite = this.sprites.get(def.name);
            const idle = npcAnimKey(def, 'idle');
            if (!sprite?.active || this.frozen.get(def.name) || !this.anims.exists(idle)) continue;
            if (this.holdsFairProp(def)) {
                // Their talk drawings move the prop and hands. Hold the current pose through the line.
                if (speakingNames.has(def.name)) sprite.anims.pause();
                else sprite.anims.resume();
                continue;
            }
            if (def.name === 'snail') {
                const puffing = sprite.anims.isPlaying && sprite.anims.currentAnim?.key === SNAIL_PUFF;
                if (snailCue && this.anims.exists(SNAIL_PUFF)) {
                    // Queue cues so quick dialogue advances cannot replace a puff that is already underway.
                    this.snailSmokeCues.push(snailCue);
                    this.snailPuffedThisLine = true;
                    if (!puffing) this.startSnailPuff(sprite);
                    continue;
                }
                // Let the exhale finish even when the player advances the text.
                if (puffing) continue;
            }
            const talk = npcAnimKey(def, 'talk');
            if (speakingNames.has(def.name) && this.anims.exists(talk)) {
                // Лёха зовёт Ксюшу взмахом карандаша только в начале знакомства.
                if (def.anim === 'lekha_express' && line?.textKey === 'express.dining.call.1' && this.anims.exists(LEKHA_CALL)) {
                    void playVisualOnce(sprite, LEKHA_CALL, talk);
                } else if (sprite.anims.isPlaying && sprite.anims.currentAnim?.key === idle
                    && npcGestureInProgress(def, sprite.anims.currentFrame?.textureFrame)) {
                    // Finish the gesture before switching to the speaking pose, where the prop is at rest.
                    const startSpeech = () => {
                        if (npcGestureInProgress(def, sprite.anims.currentFrame?.textureFrame)) return;
                        sprite.off('animationupdate', startSpeech);
                        this.pendingNpcSpeech.delete(sprite);
                        if (sprite.visible && !this.frozen.get(def.name) && sprite.anims.currentAnim?.key === idle) {
                            this.playNpcLoop(sprite, talk, def);
                        }
                    };
                    this.pendingNpcSpeech.set(sprite, startSpeech);
                    sprite.on('animationupdate', startSpeech);
                } else this.playNpcLoop(sprite, talk, def);
            } else if (sprite.anims.currentAnim?.key === talk || sprite.anims.currentAnim?.key === LEKHA_CALL) {
                this.playNpcLoop(sprite, idle, def);
            }
        }
        for (const def of this.map.sprites) {
            const sprite = this.sprites.get(def.name);
            if (!def.canTurn || !sprite) continue;
            if (speakingNames.has(def.name) || (line && this.actionHotspot?.id === def.name)) sprite.setFlipX(this.pos.x < sprite.x);
            else sprite.setFlipX(def.flip === true);
        }
        if (this.pose === 'use' || this.pose === 'loupe') return;
        const pose = line?.speaker === 'ksyusha' ? (isHihik(getGameData()?.texts.t(line.textKey) ?? '') ? 'hihik' : 'talk') : 'idle';
        if (this.pose === pose && pose !== 'hihik') return;
        if (this.pose === 'hihik' && pose === 'hihik') this.ksyusha.anims.stop();
        this.pose = pose;
        this.applyTexture();
    }

    /** A note from «М.» falls from the sky; resolves when the player closes it. */
    note (noteId: NoteId): Promise<void>
    {
        return this.talk(done => bus.on('note:closed', done), () => bus.emit('note:show', { noteId }));
    }

    dialog (dialogId: string): Promise<void>
    {
        return this.talk(
            done => bus.on('dialog:end', e => { if (e.dialogId === dialogId) done(); }),
            () => bus.emit('dialog:start', { dialogId }),
        );
    }

    /** Waits for the UI to finish a line/dialog; released early (resolved) when the scene stops. */
    private talk (listen: ((done: () => void) => () => void) | null, start: (done: () => void) => void): Promise<void>
    {
        this.talking++;
        return new Promise(resolve => {
            let off: () => void = () => {};
            const release = () => {
                if (!this.pendingTalk.delete(release)) return;
                off();
                this.talking = Math.max(0, this.talking - 1);
                resolve();
            };
            this.pendingTalk.add(release);
            if (listen) off = listen(release);
            start(release);
        });
    }

    /**
     * Zooms the camera to the hotspot being used (0.5 s) and opens the overlay screen on top.
     * Resolves true if the screen was solved, false if closed. Solving a real puzzle (P-xx) saves a checkpoint.
     */
    /** The overlay screen instance of this level (created on demand; keeps its state until the level ends). */
    ensureScreen (puzzleId: PuzzleId): OverlayScreen | null
    {
        let screen = this.screens.get(puzzleId);
        if (!screen) {
            const created = createScreen(puzzleId);
            if (!created) return null;
            screen = created;
            this.screens.set(puzzleId, screen);
        }
        return screen;
    }

    /** Ксюшу (и её тень) прячут на время эпизода за шпица. */
    setKsyushaHidden (hidden: boolean): void
    {
        this.ksyusha.setVisible(!hidden);
    }

    async openPuzzle (puzzleId: PuzzleId): Promise<boolean>
    {
        if (puzzleId === 'P-CAGE') {
            const episode = new SpitzEpisode(this);
            this.episode = episode;
            try { return await episode.run(); } finally { if (this.episode === episode) this.episode = null; }
        }
        const screen = this.ensureScreen(puzzleId);
        if (!screen) { console.warn(`[LevelScene] no overlay screen "${puzzleId}"`); return false; }
        if (openShortcut(screen)) return true;   // solved before (e.g. closed during the success animation)
        const cam = this.cameras.main;
        const h = this.actionHotspot;
        if (h) {
            const c = centroid(h.shape);
            this.cameraLocked = true;
            cam.setBounds(0, 0, this.map.widthPx, GAME_HEIGHT);
            await new Promise<void>(resolve => {
                cam.pan(zoomScrollX(c.x, this.map.widthPx) + GAME_WIDTH / 2, c.y, ZOOM_MS, 'Sine.easeInOut');
                cam.zoomTo(ZOOM_LEVEL, ZOOM_MS, 'Sine.easeInOut', false, (_c: unknown, progress: number) => { if (progress >= 1) resolve(); });
            });
        }
        bus.emit('puzzle:open', { puzzleId });
        const solved = await new Promise<boolean>(resolve => {
            const data: OverlaySceneData = {
                screen,
                services: {
                    state: gameState,
                    progress: () => { this.hints?.notifyProgress(); this.refreshVisuals(); },
                    checkpoint: () => this.checkpoint(),
                    say: (speaker, key) => this.say(speaker, key),
                    note: id => { gameState.addNote(id); return this.note(id); },
                    sfx: name => this.playSfx(name),
                },
                onFinish: resolve,
                bgKey: CLOSEUP_BG[puzzleId],
            };
            this.scene.launch('OverlayScene', data);
            this.scene.bringToTop('OverlayScene');
        });
        cam.setZoom(1).setScroll(followScrollX(this.pos.x, 0, this.map.widthPx), 0);
        this.cameraLocked = false;
        bus.emit('puzzle:close', { puzzleId, solved });
        if (solved) this.hints?.notifyProgress();   // checkpoints come from the scripts' { checkpoint: true }
        this.refreshVisuals();
        return solved;
    }

    /** Постановка сцены: камера плавно встаёт центром на точку и больше не следит за Ксюшей до `releaseCamera`. */
    panCamera (x: number, y: number, zoom: number, ms: number): Promise<void>
    {
        const cam = this.cameras.main;
        this.cameraLocked = true;
        cam.pan(x, y, ms, 'Sine.easeInOut', true);
        cam.zoomTo(zoom, ms, 'Sine.easeInOut', true);
        return new Promise(resolve => { this.time.delayedCall(ms, resolve); });
    }

    /** Камера снова ведёт Ксюшу. Перед этим её надо вернуть к масштабу 1 через `panCamera`. */
    releaseCamera (): void { this.cameraLocked = false; }

    /** Plays a registered cutscene; any click or the skip button ends it at once (with its final state). */
    async playCutscene (name: string): Promise<void>
    {
        const fn = getCutscene(name);
        if (!fn) { console.warn(`[LevelScene] unknown cutscene "${name}"`); return; }
        // Ролик закрывает весь экран: показываем его, пока шторка нового экрана ещё закрыта.
        // Катсцена на движке играет на самой сцене, ей нужна открытая шторка.
        const video = isVideoCutscene(name);
        if (!video) await this.flushReveal();
        let skip!: () => void;
        const skipped = new Promise<void>(resolve => { skip = resolve; });
        const label = getGameData()?.texts.t('ui.skip') ?? 'Пропустить';
        const btn = this.add.text(GAME_WIDTH - 32, GAME_HEIGHT - 32, `${label} ▶▶`, {
            ...canvasButton, fontSize: '34px',
        }).setOrigin(1, 1).setDepth(CAPTION_DEPTH + 1).setScrollFactor(0);
        this.pinToScreen(btn);
        this.skipCutscene = () => { this.skipCutscene = null; skip(); };
        // На ярмарке кнопка оформлена вместе с репликами в слое Vue.
        const offCloseUp = bus.on('fair:closeup', ({ active }) => btn.setVisible(!active));
        const offSkip = bus.on('fair:skip', () => this.skipCutscene?.());
        const offFilm = bus.on('video:play', () => this.releaseMusic());
        const resumeMusic = video ? undefined : getAudio()?.holdMusic();
        try {
            await fn(this, skipped);
        } finally {
            resumeMusic?.();
            offFilm();
            offCloseUp();
            offSkip();
            this.skipCutscene = null;
            btn.destroy();
            this.refreshVisuals();
        }
    }

    /** `setScrollFactor(0)` не спасает от масштаба камеры: держит надпись того же размера на том же месте экрана. */
    private pinToScreen (label: GameObjects.Text): void
    {
        const { x, y } = label;
        const place = () => {
            const { zoom } = this.cameras.main;
            label.setScale(1 / zoom).setPosition(GAME_WIDTH / 2 + (x - GAME_WIDTH / 2) / zoom, GAME_HEIGHT / 2 + (y - GAME_HEIGHT / 2) / zoom);
        };
        place();
        this.events.on('postupdate', place);
        label.once('destroy', () => this.events.off('postupdate', place));
    }

    checkpoint (): void
    {
        if (this.editorMode || gameState.holidayWalk) return;
        saveGame(gameState.toSaveData());
        bus.emit('checkpoint');
    }

    // --- hints --------------------------------------------------------------

    private hintSpeaker (): SpeakerId
    {
        if (this.episode) return 'ksyusha';   // подсказки из клетки говорит Ксюша
        return gameState.hasFlag('HOME_SPITZ_FREED') ? 'spitz' : 'ksyusha';
    }

    private onHintRequest ()
    {
        if (this.episode ? !this.episodeAcceptsInput : this.isBusy) return;
        void this.sayNextHint();
    }

    private async sayNextHint (): Promise<void>
    {
        const key = this.hints?.nextHint();
        if (!key) return;
        await this.say(this.hintSpeaker(), key);
        const where = whereHint(key, f => gameState.hasFlag(f));
        if (where) await this.say(this.hintSpeaker(), where);
    }

    // --- walking internals --------------------------------------------------

    private stepClock = 0;

    /** Footsteps by the surface of the map (Tiled property `footsteps`), one per bob period. */
    private stepSound (delta: number)
    {
        this.stepClock += delta;
        if (this.stepClock < BOB_PERIOD_MS) return;
        this.stepClock = 0;
        this.playFootstep();
    }

    private playFootstep ()
    {
        if (this.map) this.playSfx(`sfx_step_${this.map.footsteps}`);
    }

    private finishWalk ()
    {
        this.stopBob();
        const w = this.walk;
        this.walk = null;
        this.applyTexture();   // walk animation → idle
        w?.resolve();
    }

    private cancelWalk ()
    {
        this.path = [];
        const w = this.walk;
        this.walk = null;
        w?.reject(new WalkInterruptedError());
    }

    private startBob ()
    {
        if (this.bobTweens.length > 0) return;   // keep swaying smoothly when the target changes mid-walk
        this.bob.y = 0;
        this.bob.angle = -TILT_DEG;
        this.bobTweens = [
            this.tweens.add({ targets: this.bob, y: -BOB_HEIGHT, duration: BOB_PERIOD_MS / 2, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 }),
            this.tweens.add({ targets: this.bob, angle: TILT_DEG, duration: BOB_PERIOD_MS, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 }),
        ];
    }

    private stopBob ()
    {
        for (const t of this.bobTweens) t.stop();
        this.bobTweens = [];
        this.bob.y = 0;
        this.bob.angle = 0;
    }

    private faceTowards (p: Vec2)
    {
        const dx = p.x - this.pos.x;
        const dy = p.y - this.pos.y;
        if (dx === 0 && dy === 0) return;
        this.setFacing(facingFromVector(dx, dy), moveDirFromVector(dx, dy));
    }

    private applyTexture ()
    {
        if (!this.ksyusha) return;
        if (this.walk && this.pose === 'idle' && this.walkDirections.has(this.moveDir)) {
            this.ksyusha.anims.stop();
            this.ksyusha.setScale(this.depthFactor(this.pos)).setOrigin(0.5, FULL_POSE_ORIGIN_Y);
            this.syncWalkFrames(this.walk);
            return;
        }
        const left = this.facing === 'dl' || this.facing === 'ul';
        const framedPose = KSYUSHA_POSE_VISUALS[this.pose];
        const hasFramedPose = this.pose === 'loupe' ? this.textures.exists(framedPose) : this.anims.exists(framedPose);
        const listening = this.actionHotspot?.cursor === 'talk' || this.actionHotspot?.id === 'sveta';
        if (this.hasWalkFrames && !this.walk && (this.pose !== 'idle' || this.restingThreeQuarter || listening) && hasFramedPose) {
            this.restingThreeQuarter = true;
            showVisual(this.ksyusha, framedPose);
            this.ksyusha.setScale(this.depthFactor(this.pos)).setOrigin(0.5, FULL_POSE_ORIGIN_Y).setFlipX(left);
            return;
        }
        const up = this.facing === 'ur' || this.facing === 'ul';
        const walk = this.walkAnim();
        const poseKey = this.ksyushaKey(up, this.pose);
        const directionalIdle = `ksyusha_${this.charStyle()}_${this.moveDir}_idle`;
        const useDirectionalIdle = this.pose === 'idle' && this.anims.exists(directionalIdle) &&
            isPlaceholder(poseKey) && !this.anims.exists(poseKey);
        const detail = this.pose === 'idle' && !this.isBusy ? this.idleDetailKey : undefined;
        const wholeUse = this.pose === 'use' && this.textures.exists('ksyusha_full_use');
        const wholePose = wholeUse ? 'ksyusha_full_use' : FULL_POSES[this.moveDir];
        const key = walk?.key ?? (this.hasWalkFrames ? wholePose : detail ?? (useDirectionalIdle ? directionalIdle : poseKey));
        const { currentAnim, currentFrame, isPlaying } = this.ksyusha.anims;
        // Direction changes retain the current step phase.
        const directionalWalk = /^ksyusha_main_[dulr]_walk$/;
        if (isPlaying && currentAnim && currentFrame && currentAnim.key !== key &&
            directionalWalk.test(currentAnim.key) && directionalWalk.test(key)) {
            this.ksyusha.play({ key, startFrame: Math.floor((currentFrame.index - 1) * (this.anims.get(key)?.frames.length ?? currentAnim.frames.length) / currentAnim.frames.length) });
        } else {
            showVisual(this.ksyusha, key);
        }
        this.ksyusha.setScale(this.depthFactor(this.pos));
        // Directional frames already face the right way; diagonal poses are mirrored.
        const flipPose = this.hasWalkFrames ? (wholeUse ? left : this.moveDir === 'l') : !detail && !useDirectionalIdle && left;
        this.ksyusha.setFlipX(walk?.flipX ?? flipPose);
        this.ksyusha.setOrigin(0.5, key.startsWith('ksyusha_full_') ? FULL_POSE_ORIGIN_Y : 1);
    }

    /**
     * Animation of Ksyusha's walk for the current direction, if the author made one (see walkAnimChoices):
     * `ksyusha_<style>_<d|u|l|r>_walk` by the screen direction, else `ur_walk` / `dr_walk` (left mirrored).
     * Undefined when she is not walking, is in another pose or there are no walk frames.
     */
    private walkAnim (): WalkChoice | undefined
    {
        if (!this.walk || this.pose !== 'idle') return undefined;
        return walkAnimChoices(`ksyusha_${this.charStyle()}`, this.facing, this.moveDir).find(c => this.anims.exists(c.key));
    }

    private applySpitzVisual (moving: boolean)
    {
        const sp = this.spitz;
        if (!sp) return;
        if (this.hasSpitzFrames) {
            const view = walkFrameForSpeed(this.spitzPhase, this.spitzSpeed, WALK_SPEED, SPITZ_STEP_PX);
            if (view.kind === 'idle') {
                showVisual(sp, SPITZ_IDLE);
            } else {
                const key = SPITZ_WALK[view.kind];
                if (sp.anims.isPlaying) sp.anims.stop();
                if (sp.texture.key !== key) sp.setTexture(key, view.frame);
                else if (Number(sp.frame.name) !== view.frame) sp.setFrame(view.frame);
            }
            return;
        }
        if (this.spitzMoving === moving) return;
        this.spitzMoving = moving;
        const st = this.charStyle();
        const key = (moving ? firstAnimated(this, [`spitz_${st}_walk`]) : undefined) ?? `spitz_${st}_idle`;
        showVisual(sp, key);
        sp.setScale(this.depthFactor(sp));
    }

    /** One art style for the whole game (texture keys `ksyusha_main_*`, `spitz_main_*`). */
    charStyle (): 'main'
    {
        return 'main';
    }

    /** Pose textures (ASSET_REQUIREMENTS §1): dr_idle, ur_idle, dr_use, dr_talk, dr_hihik; left = mirrored. */
    private ksyushaKey (up: boolean, pose: Pose): string
    {
        const dir = pose === 'idle' && up ? 'ur' : 'dr';
        return `ksyusha_${this.charStyle()}_${dir}_${pose}`;
    }

    /** Масштаб по глубине (`map.depthScale`): подошвы выше по экрану → фигурка меньше. */
    private depthFactor (p: Vec2): number
    {
        return depthScaleAt(this.map?.depthScale, p);
    }

    private syncSprite (delta = 0)
    {
        const k = this.ksyusha;
        if (!k || this.tweens.isTweening(k)) return;
        k.setPosition(this.pos.x, this.pos.y + this.bob.y);
        k.setScale(this.depthFactor(this.pos));
        k.setAngle(this.bob.angle);
        k.setDepth(this.pos.y);
        if (this.walk && this.pose === 'idle' && this.walkDirections.has(this.moveDir)) {
            this.syncWalkFrames(this.walk);
        } else if (this.hasWalkFrames) {
            this.syncIdleTurn(delta);
        }
        if (k.texture.key === 'ksyusha_main') {
            this.updateIdleDetail(delta);
            // A subtle breathing cycle with the soles fixed at the sprite origin.
            const breath = 1 + 0.01 * (1 - Math.cos(this.idleElapsed * 2 * Math.PI / 2600));
            k.setScale(k.scaleX, k.scaleX * breath);
        }
    }

    private syncWalkFrames (walk: Walk): void
    {
        const stride = walk.turn ?? walk;
        const direction = walk.turn?.direction ?? this.moveDir;
        const view = walkFrameForSpeed(stride.phase, stride.speed, WALK_SPEED);
        const texture = view.kind === 'idle' ? FULL_POSES[direction] : WALK_TEXTURES[direction][view.kind];
        const frame = view.kind === 'idle' ? undefined : view.frame;
        if (this.ksyusha.texture.key !== texture) this.ksyusha.setTexture(texture, frame);
        else if (frame !== undefined && Number(this.ksyusha.frame.name) !== frame) this.ksyusha.setFrame(frame);
        this.ksyusha.setFlipX(direction === 'l');
    }

    private syncIdleTurn (delta: number): void
    {
        if (this.walk || this.pose !== 'idle' || this.moveDir !== 'd' || this.restingThreeQuarter
            || this.isBusy || !this.anims.exists(KSYUSHA_POSE_VISUALS.idle)) return;
        this.idleElapsed += delta;
        const time = this.idleElapsed - IDLE_TURN_DELAY_MS;
        if (time < 0) return;
        const frame = Math.floor(time / IDLE_TURN_FRAME_MS);
        if (frame >= IDLE_TURN_COUNT || !this.textures.exists(IDLE_TURN_TEXTURE)) {
            this.restingThreeQuarter = true;
            this.applyTexture();
            return;
        }
        const k = this.ksyusha;
        if (k.texture.key !== IDLE_TURN_TEXTURE) {
            k.setTexture(IDLE_TURN_TEXTURE, frame).setFlipX(this.facing === 'dl');
        } else if (Number(k.frame.name) !== frame) {
            k.setFrame(frame);
        }
    }

    private updateSnail (delta: number): void
    {
        const snail = this.sprites.get('snail');
        if (!snail?.visible || !this.anims.exists(SNAIL_PUFF)) return;
        const animation = snail.anims.currentAnim?.key;
        if (animation === SNAIL_PUFF) {
            if (!this.snailHasExhaled && Number(snail.frame.name) >= SNAIL_EXHALE_FRAME) {
                this.snailHasExhaled = true;
                const texture = this.snailSmokeCues.shift();
                if (texture) this.releaseSnailSmoke(snail, texture);
            }
            return;
        }
        const duringLine = this.snailSpeaking && animation === SNAIL_TALK && !this.snailPuffedThisLine;
        if (!duringLine && (this.isBusy || animation !== SNAIL_IDLE)) {
            this.snailIdleElapsed = 0;
            return;
        }
        this.snailIdleElapsed += delta;
        if (this.snailIdleElapsed >= (duringLine ? SNAIL_DIALOG_PUFF_MS : SNAIL_PUFF_DELAY_MS)) {
            this.snailIdleElapsed = 0;
            this.snailPuffedThisLine = duringLine;
            this.startSnailPuff(snail);
        }
    }

    private startSnailPuff (snail: GameObjects.Sprite): void
    {
        this.snailHasExhaled = false;
        snail.play(SNAIL_PUFF);
    }

    private releaseSnailSmoke (snail: GameObjects.Sprite, texture: string): void
    {
        if (!this.textures.exists(texture) || isPlaceholder(texture)) return;
        const direction = snail.flipX ? -1 : 1;
        const curl = this.add.image(snail.x + direction * snail.scaleX * 131, snail.y - snail.scaleY * 144, texture)
            .setScale(0.13).setAlpha(0.3).setDepth(Math.max(snail.depth, this.ksyusha.depth) + 1).setName('snail-smoke');
        this.tweens.add({
            targets: curl, x: curl.x + direction * 13, y: curl.y - 112, scale: 0.53, alpha: 0.91,
            duration: 640, ease: 'Sine.easeOut',
            onComplete: () => this.tweens.add({
                targets: curl, y: curl.y - 30, scale: 0.59, alpha: 0,
                delay: 650, duration: 730, ease: 'Sine.easeIn', onComplete: () => curl.destroy(),
            }),
        });
    }

    private resetIdle ()
    {
        this.idleElapsed = 0;
        if (!this.idleDetailKey) return;
        this.idleDetailKey = undefined;
        this.applyTexture();
    }

    private updateIdleDetail (delta: number)
    {
        if (this.walk || this.pose !== 'idle' || this.isBusy) {
            this.resetIdle();
            return;
        }

        this.idleElapsed += delta;
        const phoneTime = this.idleElapsed - PHONE_IDLE_MS;
        const phone = phoneTime >= 0 && phoneTime % PHONE_INTERVAL_MS < PHONE_DURATION_MS;
        const blink = this.idleElapsed % BLINK_INTERVAL_MS >= BLINK_INTERVAL_MS - BLINK_DURATION_MS;
        // Turn toward the camera to check the phone if she was looking away.
        const phoneDir = this.moveDir === 'u' ? 'd' : this.moveDir;
        const prefix = `ksyusha_${this.charStyle()}`;
        const candidate = phone ? `${prefix}_${phoneDir}_phone` : blink ? `${prefix}_${this.moveDir}_blink` : undefined;
        const key = candidate && this.anims.exists(candidate) ? candidate : undefined;
        if (key === this.idleDetailKey) return;
        this.idleDetailKey = key;
        this.applyTexture();
    }

    private syncShadows ()
    {
        const opacity = this.lighting.opacity;
        const k = this.ksyusha;
        this.ksyushaShadow.setPosition(this.pos.x, this.pos.y).setDepth(k.depth - 0.5)
            .setDisplaySize(92 * k.scaleX, 26 * k.scaleY).setVisible(k.visible).setAlpha(opacity * k.alpha);

        for (const [sprite, { image: shadow, contact }] of this.npcShadows) {
            if (!sprite.active) {
                shadow.destroy();
                this.npcShadows.delete(sprite);
                continue;
            }
            const { x, y } = contact ?? sprite;
            shadow.setPosition(x, y).setDepth(sprite.depth - 0.5)
                .setVisible(sprite.visible).setAlpha(opacity * sprite.alpha);
        }

        const sp = this.spitz;
        if (!sp || !this.spitzShadow) return;
        const scale = this.depthFactor(sp);
        this.spitzShadow.setPosition(sp.x, sp.y).setDepth(sp.depth - 0.5)
            .setDisplaySize(102 * scale, 29 * scale).setVisible(sp.visible).setAlpha(opacity * sp.alpha);
    }

    private pushTrail ()
    {
        const last = this.trail[this.trail.length - 1];
        if (!last || distance(last, this.pos) >= 4) this.trail.push({ ...this.pos });
        // keep only what the follower can need
        let len = 0;
        for (let i = this.trail.length - 1; i > 0; i--) {
            len += distance(this.trail[i], this.trail[i - 1]);
            if (len > SPITZ_FOLLOW_DIST * 3) { this.trail.splice(0, i - 1); break; }
        }
    }

    /** Walks the companion independently during a staged scene. */
    async walkSpitzTo (target: Vec2): Promise<void>
    {
        const sp = this.spitz;
        if (!sp?.active) return;
        const walkId = ++this.spitzWalkId;
        this.spitzWalkTween?.stop();
        this.spitzWalkTween = null;
        const path = this.nav.findPath(sp, target);
        for (const point of path) {
            const length = distance(sp, point);
            if (length < 1) continue;
            const initialPhase = this.spitzPhase;
            if (point.x !== sp.x) sp.setFlipX(point.x < sp.x);
            this.spitzSpeed = SPITZ_SPEED;
            const arrived = await new Promise<boolean>(resolve => {
                this.spitzWalkTween = this.tweens.add({
                    targets: sp, x: point.x, y: point.y, duration: length / SPITZ_SPEED * 1000,
                    onUpdate: tween => {
                        this.spitzPhase = initialPhase + length * tween.progress;
                        sp.setDepth(sp.y).setScale(this.depthFactor(sp));
                        this.applySpitzVisual(true);
                    },
                    onComplete: () => resolve(true),
                    onStop: () => resolve(false),
                });
            });
            if (walkId !== this.spitzWalkId) return;
            this.spitzWalkTween = null;
            if (!arrived || !sp.active) break;
        }
        if (sp !== this.spitz || !sp.active) return;
        this.spitzSpeed = 0;
        this.applySpitzVisual(false);
    }

    /** Sends the spitz to `p` and keeps him there (facing Ksyusha) until her next walk. */
    async parkSpitz (p: Vec2): Promise<void>
    {
        const sp = this.spitz;
        if (!sp?.active) return;
        this.spitzFollows = false;
        this.spitzParked = true;
        await this.walkSpitzTo(p);
        if (sp.active && Math.abs(this.pos.x - sp.x) > 1) sp.setFlipX(this.pos.x < sp.x);
    }

    private releaseParkedSpitz (): void
    {
        if (!this.spitzParked) return;
        this.spitzParked = false;
        this.spitzFollows = true;
        if (this.spitz?.active) this.trail = [{ x: this.spitz.x, y: this.spitz.y }, { ...this.pos }];
    }

    stopSpitzWalk (): void
    {
        this.spitzWalkId++;
        this.spitzWalkTween?.stop();
        this.spitzWalkTween = null;
        this.spitzSpeed = 0;
        if (this.spitz?.active) this.applySpitzVisual(false);
    }

    /** The spitz walks along Ksyusha's trail and stays SPITZ_FOLLOW_DIST behind her. */
    private updateSpitz (delta: number)
    {
        const sp = this.spitz;
        if (!this.spitzFollows || this.episode || !sp || !sp.visible || this.trail.length === 0 || this.tweens.isTweening(sp) || this.spitzActing(sp)) return;
        let remaining = SPITZ_FOLLOW_DIST;
        let target = this.trail[0];
        for (let i = this.trail.length - 1; i > 0; i--) {
            const a = this.trail[i];
            const b = this.trail[i - 1];
            const d = distance(a, b);
            if (d >= remaining) {
                const t = remaining / d;
                target = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
                remaining = 0;
                break;
            }
            remaining -= d;
        }
        // Выбираем место один раз за остановку. Катсцены сами управляют парой.
        if (this.walk || this.skipCutscene || this.spitzParked) this.restSpot = undefined;
        else {
            if (!this.restSpot || this.restSpot.facing !== this.facing || distance(this.restSpot.origin, this.pos) > 1) {
                const scale = this.depthFactor(this.pos);
                const behind = this.facing === 'ul' || this.facing === 'dl' ? 1 : -1;
                const free = (p: Vec2) => this.nav.isWalkable(p) && this.nav.canWalkBetween(sp, p)
                    && !this.hotspotAt(p) && !this.hotspotAt({ x: p.x, y: p.y - 65 * scale });
                const options = [behind, -behind].map(sign => ({
                    x: this.pos.x + sign * 175 * scale, y: this.pos.y + 32 * scale,
                }));
                if (Math.abs(sp.x - this.pos.x) >= 145 * scale && distance(sp, this.pos) < 225 * scale)
                    options.unshift({ x: sp.x, y: sp.y });
                const point = options.find(free) ?? this.trail.find(p => distance(p, this.pos) >= 140 * scale && free(p));
                this.restSpot = { origin: { ...this.pos }, facing: this.facing, point: point ?? null };
            }
            if (this.restSpot.point) {
                target = this.restSpot.point;
                remaining = 0;
            }
        }
        // The chord to the trail can cross a corner even when Ksyusha's trail goes around it.
        if (this.nav.canWalkBetween(sp, target)) {
            this.spitzDetour = [];
        } else {
            if (this.spitzDetour[0] && distance(sp, this.spitzDetour[0]) <= 0.5) this.spitzDetour.shift();
            if (!this.spitzDetour.length) this.spitzDetour = this.nav.findPath(sp, target);
            target = this.spitzDetour[0] ?? sp;
        }
        // With a short trail, stop as soon as the companion is close enough.
        const close = remaining > 0 && distance(sp, this.pos) <= SPITZ_FOLLOW_DIST && !this.spitzDetour.length;
        const gap = close ? 0 : distance(sp, target);
        if (gap <= 0.5) {
            this.spitzSpeed = 0;
            this.spitzPhase = SPITZ_STEP_PX / 2;
            this.applySpitzVisual(false);
            return;
        }
        const dx = target.x - sp.x;
        const flip = Math.abs(dx) > 1 ? dx < 0 : sp.flipX;
        if (this.hasSpitzFrames && flip !== sp.flipX && this.spitzSpeed > 0) {
            this.spitzSpeed = Math.max(0, this.spitzSpeed - SPITZ_SPEED * delta / TURN_SETTLE_MS);
            this.applySpitzVisual(false);
            return;
        }
        const maxSpeed = this.walk ? this.walk.maxSpeed + SPITZ_SPEED_BONUS : SPITZ_SPEED;
        const motion = this.hasSpitzFrames
            ? advanceWalk(this.spitzSpeed, gap, delta, maxSpeed)
            : { speed: maxSpeed, pixels: Math.min(gap, maxSpeed * delta / 1000) };
        const step = motion.pixels / gap;
        const x = sp.x + (target.x - sp.x) * step;
        const y = sp.y + (target.y - sp.y) * step;
        this.spitzSpeed = motion.speed;
        this.spitzPhase += motion.pixels;
        sp.setPosition(x, y).setDepth(y).setFlipX(flip).setScale(this.depthFactor({ x, y }));
        this.applySpitzVisual(true);
    }

    // --- drawing ------------------------------------------------------------

    private drawOutlines ()
    {
        const g = this.outlineGfx;
        if (!g || !this.map) return;
        g.clear();
        const canOutline = this.episode ? this.episodeAcceptsInput : !this.isBusy;
        const all = this.time.now < this.highlightUntil && canOutline;
        const flash = this.tapFlash && this.time.now < this.tapFlash.until ? this.tapFlash.id : null;
        const hoveringExit = this.cursorKind === 'exit' || this.cursorKind === 'exit-left';
        const next = new Set<GameObjects.Sprite>();
        const contours: Vec2[][] = [];
        const hands: { point: Vec2; direction: 'left' | 'right' | 'up' | 'down' }[] = [];
        const spitz = this.episode ? null : this.talkableSpitz();
        if (spitz && (all || (this.spitzHovered && !this.isBusy))) {
            if (!this.addSpriteOutline(spitz, next)) {
                hands.push({ point: { x: spitz.x, y: spitz.getTopCenter().y - 12 }, direction: 'down' });
            }
        }
        for (const h of this.map.hotspots) {
            if (!all && h.id !== flash && (!canOutline || hoveringExit || h.id !== this.hoverId)) continue;
            if (this.episode && !this.episode.supportsHotspot(h.id)) continue;
            if (!isHotspotActive(h, f => gameState.hasFlag(f))) continue;
            const object = this.screen?.objects?.[h.id];
            if (object) {   // экран нового формата: режим задан объектом (спека §6)
                const trigger = all ? 'hint' : h.id === flash ? 'tap' : 'hover';
                this.applyHighlight(object, resolveHighlight(object, trigger, gameState), h, next, contours, hands);
                continue;
            }
            const direction = this.exitDirection(h);
            if (direction) {
                hands.push({ point: this.map.points[`marker_${h.id}`] ?? centroid(h.shape), direction });
                continue;
            }
            let outlined = false;
            for (const name of OUTLINE_SPRITES[h.id] ?? [h.id]) {
                if (this.addSpriteOutline(this.sprites.get(name), next)) outlined = true;
            }
            if (outlined) continue;
            const contour = this.bgImage && !isPlaceholder(this.bgImage.texture.key)
                && backgroundContour(this.bgImage.texture.key, h.id, this.map.widthPx, this.map.backgroundOffsetX);
            if (contour) {
                contours.push(contour);
            } else {
                // Some hotspots are locations (an edge of the screen, for example).
                hands.push({ point: this.map.points[`marker_${h.id}`] ?? centroid(h.shape), direction: 'down' });
            }
        }
        if (canOutline) {
            for (const [name, mode] of this.activeHighlights.active(f => gameState.hasFlag(f))) {
                const object = this.screen?.objects?.[name];
                if (object) this.applyHighlight(object, mode, this.map.hotspots.find(h => h.id === name), next, contours, hands);
            }
        }
        for (const object of this.outlinedSprites) {
            if (!next.has(object) && object.active) object.renderFilters = false;
        }
        this.outlinedSprites = next;
        if (contours.length > 0) {
            for (const [width, color] of [[9, 0x39263a], [4, 0xffe6a3]]) {
                g.lineStyle(width, color, 0.95);
                for (const contour of contours) {
                    tracePath(g, contour, true);
                    g.strokePath();
                }
            }
        }
        if (hands.length > 0) {
            g.lineStyle(4, 0x39201a);
            g.fillStyle(0xffe6a3);
            for (const { point, direction } of hands) {
                tracePath(g, pointingHand(point, direction), true);
                g.fillPath();
                g.strokePath();
            }
        }
    }

    /** Рисует режим подсветки объекта: свечение спрайтов, контур, стрелка; запасной вариант — контур клика. */
    private applyHighlight (
        object: ResolvedObject, mode: ResolvedMode, h: HotspotDef | undefined, next: Set<GameObjects.Sprite>,
        contours: Vec2[][], hands: { point: Vec2; direction: 'left' | 'right' | 'up' | 'down' }[],
    ): void
    {
        if (mode === 'none') return;
        if (mode === 'exit') {
            const direction = h ? this.exitDirection(h) : null;
            if (direction && h) {
                hands.push({ point: this.map.points[`marker_${h.id}`] ?? centroid(h.shape), direction });
                return;
            }
            mode = { contour: 'click' };
        }
        if (mode === 'glow') {
            let outlined = false;
            for (const name of [...object.spriteNames, ...object.withNames]) {
                if (this.addSpriteOutline(this.sprites.get(name), next)) outlined = true;
            }
            if (outlined) return;
            mode = { contour: 'click' };
        }
        if ('contour' in mode) {
            const poly = mode.contour === 'click' ? h?.shape ?? object.clickShape : mode.contour.map(([x, y]) => ({ x, y }));
            if (poly) contours.push(poly);
            else hands.push({ point: { x: object.at.x, y: object.at.y }, direction: 'down' });
            return;
        }
        hands.push({ point: { x: object.at.x + mode.arrow[0], y: object.at.y + mode.arrow[1] }, direction: mode.dir });
    }

    private addSpriteOutline (sprite: GameObjects.Sprite | undefined, outlines: Set<GameObjects.Sprite>): boolean
    {
        if (!sprite?.visible || !sprite.active) return false;
        if (sprite.alpha === 0 || isPlaceholder(sprite.texture.key)) return false;
        if (!this.outlineFilters.has(sprite)) {
            sprite.enableFilters();
            if (!sprite.filters) return false;   // Canvas renderer
            sprite.filters.external.addGlow(0xffe6a3, 5, 0, 1, false, 8, 6);
            this.outlineFilters.add(sprite);
        }
        sprite.renderFilters = true;
        outlines.add(sprite);
        return true;
    }

    private drawDebug ()
    {
        const g = this.debugGfx;
        if (!g || !this.map) return;
        g.clear();
        g.fillStyle(0x00ff00, 0.25);
        for (const poly of this.map.walkable) { tracePath(g, poly, true); g.fillPath(); }
        g.fillStyle(0xff0000, 0.35);
        for (const poly of this.navigationBlockers) { tracePath(g, poly, true); g.fillPath(); }
        g.fillStyle(0xffff00, 0.3);
        g.lineStyle(2, 0xffff00, 0.9);
        for (const h of this.map.hotspots) {
            tracePath(g, h.shape, true);
            g.fillPath();
            g.strokePath();
            g.fillCircle(h.approach.x, h.approach.y, 6);
        }
        if (this.path.length > 0) {
            g.lineStyle(4, 0x00ffff, 1);
            tracePath(g, [this.pos, ...this.path], false);
            g.strokePath();
            g.fillStyle(0x00ffff, 1);
            for (const p of this.path) g.fillCircle(p.x, p.y, 5);
        }
    }
}

/** Placeholder label for a character: the name from characters.json (no Russian strings in code). */
export function characterName (id: SpeakerId): string
{
    return getGameData()?.texts.name(id) ?? id;
}

/** «Хихик» lines get the hihik pose and the sparkle sound. */
export function isHihik (text: string): boolean
{
    return /хихик/i.test(text);
}

/** Background picture of each close-up screen (ASSET_REQUIREMENTS §2), drawn under the screen when it exists. */
/** Background of a close-up screen (key of assets.json); plans 2–4 add theirs. */
const CLOSEUP_BG: Partial<Record<PuzzleId, string>> = {
    fridge: 'close_fridge',
};

function centroid (poly: readonly Vec2[]): Vec2
{
    const n = poly.length || 1;
    return { x: poly.reduce((a, p) => a + p.x, 0) / n, y: poly.reduce((a, p) => a + p.y, 0) / n };
}

// Downward-pointing hand silhouette, with the fingertip at the marker origin.
const POINTING_HAND = [
    [0, 0], [5, -2], [6, -6], [6, -29], [13, -23], [18, -23],
    [21, -28], [20, -32], [10, -48], [10, -60], [-17, -60],
    [-17, -48], [-23, -35], [-23, -27], [-19, -23], [-14, -24],
    [-10, -22], [-5, -24], [-5, -5], [-4, -2],
] as const;

function pointingHand (tip: Vec2, direction: 'left' | 'right' | 'up' | 'down'): Vec2[]
{
    const angle = direction === 'left' ? Math.PI / 3 : direction === 'right' ? -Math.PI / 3 : direction === 'up' ? Math.PI : 0;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    return POINTING_HAND.map(([x, y]) => ({ x: tip.x + x * cos - y * sin, y: tip.y + x * sin + y * cos }));
}

function ignoreInterrupt (e: unknown): void
{
    if (!(e instanceof WalkInterruptedError)) throw e;
}

function tracePath (g: GameObjects.Graphics, pts: readonly Vec2[], close: boolean): void
{
    g.beginPath();
    pts.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    if (close) g.closePath();
}

/** Доля высоты кадра до первой строки с непрозрачным пикселем (0 — если кадр не прочитать). */
function opaqueTopShare (frame: Textures.Frame): number
{
    const image = frame.source.image as CanvasImageSource | undefined;
    const w = Math.max(1, Math.floor(frame.cutWidth));
    const h = Math.max(1, Math.floor(frame.cutHeight));
    if (!image || isPlaceholder(frame.texture.key)) return 0;
    try {
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return 0;
        const s = pixelScale(frame.source);   // копия для телефона меньше текстуры (assets/mobile.ts)
        ctx.drawImage(image, frame.cutX * s.x, frame.cutY * s.y, w * s.x, h * s.y, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 24) {
                const trimY = frame.trimmed ? frame.y : 0;
                return (trimY + y) / Math.max(1, frame.realHeight);
            }
        }
    } catch { /* чужой источник или не картинка — берём край кадра */ }
    return 0;
}
