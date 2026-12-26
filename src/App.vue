<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { getAudio } from './game/audio/AudioManager';
import { bus, type SceneCursor } from './events';
import { loadData } from './game/data/loadData';
import { getGameData, setGameData } from './game/data/gameData';
import { GAME_HEIGHT, GAME_WIDTH, type CursorKind, type ItemId, type LevelId } from './game/data/types';
import { isTransitioning, setPaused, startLevel, stopLevel } from './game/controller';
import { createArcade } from './game/arcade';
import { isDebug } from './game/debug';
import { isEditorMode } from './editor/flag';
import { gameState } from './state/gameState';
import { loadGame } from './state/SaveService';
import { startScreen } from './game/levels';
import { applySpitzName } from './game/data/names';
import { PUZZLES_WITH_ITEMS, type ArcadePuzzle } from './game/data/puzzles';
import { needsLoupe } from './game/script/selectSteps';
import PhaserGame from './PhaserGame.vue';
import Credits from './ui/Credits.vue';
import PostCredits from './ui/PostCredits.vue';
import DebugPanel from './ui/DebugPanel.vue';
import EndingCard from './ui/EndingCard.vue';
import DialogBox from './ui/DialogBox.vue';
import Hud from './ui/Hud.vue';
import FairCaption from './ui/FairCaption.vue';
import Inventory from './ui/Inventory.vue';
import MainMenu from './ui/MainMenu.vue';
import ArcadeMenu from './ui/ArcadeMenu.vue';
import NameChoice from './ui/NameChoice.vue';
import NoteCard from './ui/NoteCard.vue';
import ClueCloseup from './ui/ClueCloseup.vue';
import VideoOverlay from './ui/VideoOverlay.vue';
import PickupArrive from './ui/PickupArrive.vue';
import AchievementToast from './ui/AchievementToast.vue';
import { album, unlockEarned } from './game/achievements/album';
import { earnedIds } from './game/achievements/achievements';
import Notebook from './ui/Notebook.vue';
import CityMap from './ui/CityMap.vue';
import TalkMenu from './ui/TalkMenu.vue';
import PauseMenu from './ui/PauseMenu.vue';
import LoadingOverlay from './ui/LoadingOverlay.vue';
import RotateOverlay from './ui/RotateOverlay.vue';
import { UI_FONT } from './ui/canvasTheme';
import preloadList from 'virtual:preload-files';
import { audioFormat, preloadFiles, selectFiles } from './game/assets/preload';
import { mobileAssets } from './game/assets/mobile';
import { preferMediaPlayback, unmuteWithSilentLoop } from './ui/audioSession';
import { enterMobileFullscreen, isFullscreen } from './ui/fullscreen';
import { useStageRect } from './ui/stage';
import { closeGameOverlays, uiState } from './ui/uiState';

const cursorAsset = (name: Exclude<CursorKind, 'default'>, hotspot: string, fallback: string) =>
    `url(${import.meta.env.BASE_URL}assets/img/ui/cursor_${name}.png) ${hotspot}, ${fallback}`;
const CURSORS: Record<SceneCursor, string> = {
    default: 'var(--cursor-default)',
    hand: cursorAsset('hand', '4 4', 'pointer'),
    eye: cursorAsset('eye', '11 11', 'zoom-in'),
    gear: cursorAsset('gear', '16 16', 'pointer'),
    talk: cursorAsset('talk', '5 27', 'pointer'),
    exit: `url(${import.meta.env.BASE_URL}assets/img/ui/cursor_exit.svg) 27 9, pointer`,
    'exit-left': `url(${import.meta.env.BASE_URL}assets/img/ui/cursor_exit_left.svg) 5 9, pointer`,
    walk: 'var(--cursor-walk)',
    sniff: `url(${import.meta.env.BASE_URL}assets/img/ui/cursor_sniff.svg) 8 7, zoom-in`,
    bark: `url(${import.meta.env.BASE_URL}assets/img/ui/cursor_bark.svg) 5 15, pointer`,
};
const CHECKPOINT_ICON_MS = 1500;
const STUDIO_SPLASH_MS = 2200;
const DISCLAIMER_MS = 7000;
const studioArtwork = `${import.meta.env.BASE_URL}assets/img/ui/light-moon.png`;
const disclaimerSpitz = `${import.meta.env.BASE_URL}assets/img/ui/disclaimer-spitz.webp`;

const stage = useStageRect();
const debug = isDebug();
const dialogBox = ref<InstanceType<typeof DialogBox> | null>(null);
const menuKey = ref(0);
const openArcadePuzzle = createArcade();
const closeArcadePuzzle = ref<(() => void) | null>(null);
const introActive = ref(false);
const fairCloseUp = ref(false);
const fairCaption = ref<string | null>(null);
const videoActive = ref(false);   // идёт ролик-катсцена: игровой интерфейс спрятан
const itemDragging = ref(false);
const hudVisible = computed(() => !introActive.value && !videoActive.value && !fairCloseUp.value && !uiState.ending);
const inventoryVisible = computed(() => hudVisible.value
    && !(gameState.levelId === 'HOME' && gameState.screenId === 'party')
    && uiState.playAs !== 'spitz' && (!uiState.puzzleOpen || uiState.puzzleTakesItems));
const pickupHold = computed(() => fairCloseUp.value || videoActive.value || !!uiState.ending || dialogBox.value?.hasChoices === true
    || uiState.notebookOpen || uiState.mapOpen);
/** Докачка всей игры при запуске: сколько байт из скольких (null — не идёт). */
const preload = ref<{ loaded: number; total: number } | null>(null);
const preloadPct = computed(() => preload.value && preload.value.total > 0 ? Math.floor(preload.value.loaded / preload.value.total * 100) : 0);
const mb = (bytes: number) => Math.round(bytes / 1e6);
const sceneCursor = computed(() => uiState.screen === 'game' && !uiState.puzzleOpen ? CURSORS[uiState.cursor] : undefined);
const minTouch = computed(() => `${Math.ceil(44 / Math.max(stage.scale, 0.01))}px`);
/** Весь экран (безопасная зона) в единицах игры: HUD и инвентарь прижаты к его краям. */
const frameStyle = computed(() => ({
    left: `${stage.frameLeft}px`, top: `${stage.frameTop}px`,
    width: `${stage.frameWidth}px`, height: `${stage.frameHeight}px`,
    transform: `scale(${stage.scale})`,
    // touch targets at least 44×44 CSS px (UI_UX §6), whatever the scale of the 1920×1080 layer
    '--min-touch': minTouch.value,
    // полоса жеста «Домой» снизу (iPhone), в единицах игры
    '--home': `calc(env(safe-area-inset-bottom, 0px) / ${Math.max(stage.scale, 0.01)})`,
    '--ox': `${stage.offsetX}px`, '--oy': `${stage.offsetY}px`,
}));
/** Сцена 1920×1080 по центру рамки — там же, где canvas Phaser. */
const stageStyle = computed(() => ({
    left: `${stage.offsetX}px`, top: `${stage.offsetY}px`, width: `${GAME_WIDTH}px`, height: `${GAME_HEIGHT}px`,
}));

function inspectItem (id: ItemId) {
    const def = getGameData()?.items[id];
    if (!def) return;
    const canSee = !needsLoupe(gameState.levelId, gameState.screenId) || gameState.hasFlag('TOWER_LOUPE_GOT');
    dialogBox.value?.sayLocal('ksyusha', canSee ? def.inspectKey : 'common.needLoupe');
}

function play (level: LevelId, screen?: string | null) {
    introActive.value = false;
    fairCloseUp.value = false;
    fairCaption.value = null;
    videoActive.value = false;
    closeGameOverlays();
    uiState.paused = false;
    uiState.dialogActive = false;
    uiState.activePuzzle = null;
    uiState.nameOpen = false;
    uiState.talkId = null;
    uiState.screen = 'game';
    const texts = getGameData()?.texts;
    if (texts) applySpitzName(gameState, texts);   // the chosen name (or «Шпиц») in every line from the first one
    startLevel(level, screen);
}

function newGame () {
    void enterMobileFullscreen();   // синхронно в жесте игрока (клик по «Начать»)
    const save = loadGame();
    const completed = gameState.completed || !!(save?.completed || save?.flags.GAME_COMPLETED);
    gameState.reset();
    gameState.completed = completed;
    play('HOME');
}

function continueGame () {
    void enterMobileFullscreen();
    const save = loadGame();
    if (!save) { menuKey.value++; return; }
    gameState.loadFrom(save);   // an unfinished puzzle starts over: puzzle state is not saved
    play(save.levelId, startScreen(save.levelId, save.screenId));
}

function holidayWalk () {
    const save = loadGame();
    if (save && save.flags.GAME_COMPLETED && save.flags.MIDNIGHT) gameState.loadFrom(save);
    else if (!gameState.hasFlag('GAME_COMPLETED') || !gameState.hasFlag('MIDNIGHT')) return;
    gameState.holidayWalk = true;
    uiState.ending = null;
    play('SQUARE', 'tree');
}

function showArcade () {
    void enterMobileFullscreen();
    uiState.screen = 'arcade';
}

function playArcadePuzzle (puzzle: ArcadePuzzle) {
    if (closeArcadePuzzle.value) return;
    closeArcadePuzzle.value = openArcadePuzzle(puzzle, () => { closeArcadePuzzle.value = null; });
}

function endingNext () {
    uiState.ending = 'credits';
    bus.emit('ending:credits');
}

function creditsDone () {
    if (uiState.ending !== 'credits') return;
    uiState.ending = 'post';
}

/** Portrait phone: the game is paused under the rotate screen and resumes as it was (unless paused by the player). */
let pausedByRotation = false;
function onRotate (portrait: boolean) {
    uiState.portrait = portrait;
    if (uiState.screen !== 'game' && uiState.screen !== 'arcade') return;
    if (portrait && !uiState.paused) {
        pausedByRotation = true;
        setPaused(true);
        getAudio()?.setPaused(true);
    } else if (!portrait && pausedByRotation) {
        pausedByRotation = false;
        setPaused(uiState.paused);
        getAudio()?.setPaused(uiState.paused);
    }
}

function pause (on: boolean) {
    if (uiState.screen !== 'game' || uiState.ending || (on && isTransitioning())) return;   // no pause over the card / credits / a transition
    uiState.paused = on;
    setPaused(on);
    getAudio()?.setPaused(on);   // music at 30 %
}

// --- audio: unlock on the first interaction, settings, menu music, UI sounds ---------------------------
function unlockAudio () {
    unmuteWithSilentLoop();   // iPhone в беззвучном режиме: иначе звук только в наушниках (ui/audioSession.ts)
    getAudio()?.unlock();
}
watch(() => ({ ...uiState.settings }), s => getAudio()?.applySettings(s), { deep: true });
function menuAudio () {
    const a = getAudio();
    if (!a) return;
    a.applySettings(uiState.settings);
    if (uiState.screen === 'menu' || uiState.screen === 'arcade') {
        a.playMusic('mus_menu');
        a.playAmbient(null);
        a.setPaused(false);
    }
}
watch(() => uiState.screen, menuAudio);
watch(() => gameState.inventory.length, (n, o) => { if (n > o) getAudio()?.playSfx('sfx_pickup'); });
watch(() => gameState.parts.length, (n, o) => { if (n > o) getAudio()?.playSfx('sfx_part'); });
// Ачивки выводятся из флагов прогресса: открываем комиксы Альбома, как только флаг поставлен.
watch(() => earnedIds(gameState).join(), () => { if (uiState.screen === 'game' && !gameState.holidayWalk) unlockEarned(gameState); });
// Тосты — только в игре; ачивка, открытая финалом, ждёт в Альбоме главного меню.
watch(() => uiState.screen, s => { if (s !== 'game') album.toasts = []; });
function onUiClick (e: MouseEvent) {
    if ((e.target as HTMLElement | null)?.closest('button')) getAudio()?.playSfx('sfx_click');
}

/** Режим редактора `?edit=1` (только dev): весь игровой интерфейс скрыт. */
const editorMode = import.meta.env.DEV && isEditorMode();
const startupScreen = ref<'studio' | 'disclaimer' | null>(editorMode ? null : 'studio');
let startupTimer: ReturnType<typeof setTimeout> | undefined;

/** Phaser создан: меню получает музыку; в режиме `?edit=1` (только dev) сразу открывается редактор. */
function onPhaserReady () {
    menuAudio();
    if (import.meta.env.DEV && isEditorMode()) void import('./editor').then(m => m.startEditor());
}

function toMenu () {
    stopLevel();
    closeArcadePuzzle.value = null;
    pausedByRotation = false;
    getAudio()?.setPaused(false);
    closeGameOverlays();
    uiState.ending = null;
    uiState.puzzleTakesItems = false;
    uiState.paused = false;
    uiState.dialogActive = false;
    uiState.activePuzzle = null;
    uiState.nameOpen = false;
    uiState.talkId = null;
    uiState.screen = 'menu';
    menuKey.value++;   // re-read the save for "Continue"
}

function onKey (e: KeyboardEvent) {
    if (e.defaultPrevented || e.code !== 'Escape') return;
    if (uiState.screen === 'arcade') {
        if (closeArcadePuzzle.value) closeArcadePuzzle.value();
        else toMenu();
        return;
    }
    if (uiState.screen !== 'game') return;
    if (!uiState.paused && (uiState.notebookOpen || uiState.mapOpen)) {
        uiState.notebookOpen = false;
        uiState.mapOpen = false;
        return;
    }
    pause(!uiState.paused);
}

let checkpointTimer: ReturnType<typeof setTimeout> | null = null;
const offs: (() => void)[] = [];
/** Safari на iPhone увеличивает страницу щипком и без оглядки на touch-action. */
const onGesture = (e: Event) => e.preventDefault();
const onFsChange = () => { uiState.settings.fullscreen = isFullscreen(); };

onMounted(async () => {
    if (startupScreen.value === 'studio') {
        startupTimer = setTimeout(() => {
            startupScreen.value = 'disclaimer';
            startupTimer = setTimeout(() => { startupScreen.value = null; }, DISCLAIMER_MS);
        }, STUDIO_SPLASH_MS);
    }
    offs.push(
        bus.on('cursor', ({ kind }) => { uiState.cursor = kind; }),
        bus.on('scene:ready', () => { uiState.cursor = 'default'; }),
        bus.on('item:dragging', ({ on }) => { itemDragging.value = on; }),
        bus.on('l01:intro', ({ active }) => { introActive.value = active; }),
        bus.on('fair:closeup', ({ active }) => { fairCloseUp.value = active; }),
        bus.on('fair:caption', key => { fairCaption.value = key; }),
        bus.on('video:play', () => { videoActive.value = true; }),
        bus.on('video:done', () => { videoActive.value = false; }),
        bus.on('video:stop', () => { videoActive.value = false; }),
        bus.on('puzzle:open', ({ puzzleId }) => {
            uiState.activePuzzle = puzzleId;
            uiState.puzzleTakesItems = PUZZLES_WITH_ITEMS.includes(puzzleId);
        }),
        bus.on('puzzle:close', () => { uiState.activePuzzle = null; uiState.puzzleTakesItems = false; }),
        bus.on('name:open', () => { uiState.nameOpen = true; }),
        bus.on('name:done', () => { uiState.nameOpen = false; }),
        bus.on('talk:open', ({ talkId }) => { uiState.talkId = talkId; }),
        bus.on('talk:close', () => { uiState.talkId = null; }),
        bus.on('ending:card', () => { uiState.ending = 'card'; }),
        bus.on('checkpoint', () => {
            uiState.checkpointVisible = true;
            if (checkpointTimer) clearTimeout(checkpointTimer);
            checkpointTimer = setTimeout(() => { uiState.checkpointVisible = false; }, CHECKPOINT_ICON_MS);
        }),
    );
    window.addEventListener('keydown', onKey);
    preferMediaPlayback();   // до первого звука: звук игры — «воспроизведение», а не фон (ui/audioSession.ts)
    window.addEventListener('pointerdown', unlockAudio, { capture: true });
    window.addEventListener('keydown', unlockAudio, { capture: true });
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('gesturestart', onGesture, { passive: false });
    try {
        // Phaser draws text into a texture, so the font must be ready before the first scene.
        const [data] = await Promise.all([
            loadData(),
            document.fonts.load(`36px ${UI_FONT}`, 'Реплика').catch(() => []),
        ]);
        setGameData(data);
        // Вся игра (картинки, звук, ролики) скачивается до меню — дальше в игре нет пауз на сеть.
        // На dev-сервере выключено (редактор, e2e); включить: ?preload=1.
        if (import.meta.env.PROD || new URLSearchParams(location.search).has('preload')) {
            const probe = document.createElement('audio');
            const files = selectFiles(preloadList, audioFormat(t => probe.canPlayType(t)), mobileAssets());
            preload.value = { loaded: 0, total: files.reduce((n, f) => n + f.size, 0) };
            await preloadFiles(files, { onProgress: (loaded, total) => { preload.value = { loaded, total }; } });
            preload.value = null;
        }
        uiState.screen = 'menu';
    } catch (e) {
        console.error(e);
        uiState.screen = 'error';
    }
});
onUnmounted(() => {
    clearTimeout(startupTimer);
    offs.forEach(off => off());
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('pointerdown', unlockAudio, { capture: true });
    window.removeEventListener('keydown', unlockAudio, { capture: true });
    document.removeEventListener('fullscreenchange', onFsChange);
    document.removeEventListener('gesturestart', onGesture);
});
</script>

<template>
    <div v-if="startupScreen === 'studio'" class="startup-splash studio-splash" data-test="studio-splash">
        <figure :style="{ animationDuration: `${STUDIO_SPLASH_MS}ms` }">
            <img :src="studioArtwork" alt="" width="1254" height="1254" />
            <figcaption>Light Moon</figcaption>
        </figure>
    </div>
    <section v-else-if="startupScreen === 'disclaimer'" class="startup-splash disclaimer" aria-labelledby="disclaimer-title" data-test="startup-disclaimer">
        <div>
            <h1 id="disclaimer-title">Дисклеймер</h1>
            <p>Персонажи игры вымышлены. Любые совпадения с реальными людьми случайны. При создании персонажей характеры реальных людей не учитывались.</p>
            <img :src="disclaimerSpitz" alt="Шпиц поднимает лапу и невинно косится в сторону" width="480" height="477" />
            <p class="disclaimer-aside">Шпиц клянётся, что это просто забавное совпадение.</p>
        </div>
    </section>
    <div v-else class="root" :class="{ 'cursor-grabbing': itemDragging && uiState.screen === 'game' }">
        <RotateOverlay @change="onRotate" />
        <PhaserGame v-if="uiState.screen !== 'loading' && uiState.screen !== 'error'" :style="{ cursor: sceneCursor }" @ready="onPhaserReady" />
        <div v-if="uiState.screen === 'loading'" class="msg" role="status" data-test="app-loading">
            <span class="flake" aria-hidden="true">❄</span>
            <template v-if="preload">
                <span class="preload-pct" data-test="preload-pct">Загрузка… {{ preloadPct }}%</span>
                <span class="preload-bar" aria-hidden="true"><span :style="{ width: `${preloadPct}%` }" /></span>
                <span class="preload-mb">{{ mb(preload.loaded) }} из {{ mb(preload.total) }} МБ</span>
            </template>
            <template v-else>Загрузка…</template>
        </div>
        <div v-if="uiState.screen === 'error'" class="msg" role="alert">Не удалось загрузить игру. Обновите страницу.</div>
        <!--
            Phaser listens to mousedown/touchstart on window and treats clicks on DOM UI as clicks on the game.
            Stopping propagation here keeps clicks on Vue UI (dialog, HUD, inventory, menus) away from the scene.
        -->
        <div
            v-if="uiState.screen !== 'loading' && uiState.screen !== 'error'" class="frame" :class="{ rails: stage.rails }" :style="frameStyle"
            @mousedown.stop @touchstart.stop @click="onUiClick"
        >
            <!-- HUD и инвентарь — по краям всего экрана (на широком телефоне — в полях по бокам от сцены). -->
            <template v-if="uiState.screen === 'game' && !editorMode">
                <Hud v-show="hudVisible" @pause="pause(true)" />
                <!-- Hidden on overlay screens that take no items. -->
                <div v-show="inventoryVisible" class="layer"><Inventory @inspect="inspectItem" /></div>
            </template>
            <div id="ui-stage" class="stage" :style="stageStyle">
                <template v-if="uiState.screen === 'game' && editorMode">
                    <LoadingOverlay />   <!-- режим редактора ?edit=1: игровых интерфейсов нет -->
                </template>
                <template v-else-if="uiState.screen === 'game'">
                    <NameChoice v-if="uiState.nameOpen" />
                    <TalkMenu v-if="uiState.talkId" :key="uiState.talkId" :talk-id="uiState.talkId" />
                    <PickupArrive :inventory-visible="inventoryVisible" :hold="pickupHold" />
                    <ClueCloseup />
                    <DialogBox ref="dialogBox" />
                    <FairCaption v-if="fairCaption" :key="fairCaption" :text-key="fairCaption" />
                    <button v-if="fairCloseUp" class="fair-skip" data-test="fair-skip" @click="bus.emit('fair:skip')">
                        {{ getGameData()?.texts.t('ui.skip') }}
                        <span aria-hidden="true"></span>
                    </button>
                    <Notebook v-if="uiState.notebookOpen" />
                    <CityMap v-if="uiState.mapOpen" />
                    <NoteCard />
                    <VideoOverlay />
                    <AchievementToast :hold="!hudVisible || uiState.paused" />
                    <DebugPanel v-if="debug && !introActive && !videoActive && !fairCloseUp" @jump="s => play(s.level, s.screen)" />
                    <EndingCard v-if="uiState.ending === 'card'" @next="endingNext" />
                    <Credits v-if="uiState.ending === 'credits'" @done="creditsDone" />
                    <PostCredits v-if="uiState.ending === 'post'" @walk="holidayWalk" @done="toMenu" />
                    <LoadingOverlay />
                    <PauseMenu v-if="uiState.paused" @resume="pause(false)" @to-menu="toMenu" />
                </template>
                <MainMenu v-else-if="uiState.screen === 'menu'" :key="menuKey" :debug="debug" @start="newGame" @continue="continueGame" @arcade="showArcade" @walk="holidayWalk" />
                <ArcadeMenu v-else-if="!closeArcadePuzzle" @play="playArcadePuzzle" @back="toMenu" />
            </div>
        </div>
    </div>
</template>

<style scoped>
@font-face {
    font-family: 'Germania One';
    src: url('/assets/fonts/GermaniaOne-Regular.ttf') format('truetype');
    font-display: swap;
}
.startup-splash { position: absolute; inset: 0; display: grid; place-items: center; background: #000; color: #fff; }
.studio-splash figure { display: flex; align-items: center; margin: 0; animation: studio-splash ease-in-out both; }
.studio-splash img { display: block; width: min(54vw, 79dvh, 480px); height: auto; }
.studio-splash figcaption {
    position: relative;
    margin-block-start: -0.75em;
    margin-inline-start: clamp(-42px, -4vw, -12px);
    font: 400 clamp(24px, min(8vw, 16dvh), 78px)/1 'Germania One', Georgia, serif;
    white-space: nowrap;
    animation: studio-name 620ms 140ms ease-out both;
}
@keyframes studio-splash { 0%, 100% { opacity: 0; } 18%, 82% { opacity: 1; } }
@keyframes studio-name { from { opacity: 0; transform: translateX(10px); } to { opacity: 1; transform: translateX(0); } }
.disclaimer {
    padding: clamp(12px, 4dvh, 36px) clamp(16px, 5vw, 48px);
    overflow: auto;
    text-align: center;
    font: 400 clamp(16px, 2.4vw, 20px)/1.5 system-ui, sans-serif;
    color: #e4e0db;
}
.disclaimer > div { max-width: 36em; }
.disclaimer h1 {
    margin: 0 0 clamp(8px, 2.5dvh, 22px);
    color: #fff;
    font-size: clamp(18px, 3vw, 26px);
    line-height: 1.2;
    letter-spacing: 0.18em;
    text-transform: uppercase;
}
.disclaimer p { margin: 0; }
.disclaimer img {
    display: block;
    width: min(40vw, 34dvh, 200px);
    height: auto;
    margin: clamp(8px, 3dvh, 24px) auto 0.4em;
}
.disclaimer .disclaimer-aside {
    color: var(--ui-gold);
    font: 500 1em/1.35 var(--ui-font);
}
.root { position: relative; width: 100%; height: 100%; cursor: var(--cursor-default); font-family: var(--ui-font); background: #0a1121; }
.frame { position: absolute; transform-origin: 0 0; pointer-events: none; overflow: hidden; user-select: none; }
/* Окна сцены могут выходить за 1920×1080 в поля (затемнение, фон меню) — обрезает их рамка. */
.stage { position: absolute; pointer-events: none; }
.fair-skip {
    position: absolute; right: var(--ui-edge); bottom: var(--ui-bottom);
    display: flex; align-items: center; gap: 20px; padding: 12px 30px;
    min-height: max(76px, var(--min-touch)); pointer-events: auto; cursor: var(--cursor-action);
    font: 700 max(34px, var(--mobile-small, 0px))/1.2 var(--ui-font); color: var(--ui-cream);
    background: linear-gradient(#99394a, #641e31 65%, #511526);
    border: 4px solid #ffda84; border-radius: 100px;
    box-shadow: inset 0 0 0 3px #56201e, inset 0 0 0 5px #ca874d, 0 0 0 3px #50251a, 0 6px 12px #160e2499;
    text-shadow: 0 2px 2px #49131d;
}
.fair-skip::before { content: '✦'; color: #ffda84; font-size: .8em; }
.fair-skip span { display: flex; gap: 2px; }
.fair-skip span::before, .fair-skip span::after {
    content: ''; border-block: .32em solid transparent; border-left: .44em solid #ffda84;
}
.fair-skip:hover, .fair-skip:focus-visible { filter: brightness(1.18); }
.fair-skip:active { transform: translateY(3px); }
.layer { position: absolute; inset: 0; pointer-events: none; }
.flake { display: inline-block; font-size: 72px; color: var(--ui-gold); animation: spin 3s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.preload-pct { font-variant-numeric: tabular-nums; }
.preload-bar { width: min(560px, 70vw); height: 10px; border-radius: 5px; background: rgba(255, 255, 255, 0.15); overflow: hidden; }
.preload-bar > span { display: block; height: 100%; background: var(--ui-gold); transition: width 0.2s linear; }
.preload-mb { font-size: 18px; opacity: 0.75; font-variant-numeric: tabular-nums; }
.msg { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 24px; background: var(--ui-night-fill); color: var(--ui-cream); font-size: 24px; text-align: center; }
@media (prefers-reduced-motion: reduce) { .studio-splash figure, .studio-splash figcaption, .flake { animation: none; } }
</style>

<style src="./ui/theme.css"></style>
