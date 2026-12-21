<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';
import { mapAvailable } from '../game/controller';
import { stageRect } from './stage';
import { isTouchDevice } from './fullscreen';

const art = `${import.meta.env.BASE_URL}assets/img`;
const emit = defineEmits<{ pause: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
/** На ПК в подсказке кнопки — клавиша; на телефоне подсказок при наведении нет, клавиш тоже. */
const finePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;
const compactIcons = computed(() => stageRect.rails || isTouchDevice());
const tip = (k: string, key: string) => (finePointer ? `${t(k)} (${key})` : t(k));
const spitzVisible = computed(() => gameState.hasFlag('HOME_SPITZ_FREED'));
const notebookVisible = computed(() => gameState.hasFlag('HOME_NOTEBOOK_GOT'));
const mapVisible = computed(() => gameState.hasFlag('SQUARE_REACHED'));
const offClue = bus.on('clue:new', () => { uiState.notebookNew = true; });
const offMode = bus.on('spitz:mode', ({ on }) => { uiState.playAs = on ? 'spitz' : 'ksyusha'; });

function notebook () {
    if (uiState.dialogActive || uiState.paused || uiState.puzzleOpen || !notebookVisible.value) return;
    uiState.notebookOpen = !uiState.notebookOpen;
    uiState.notebookNew = false;
}

function cityMap () {
    if (uiState.mapOpen) { uiState.mapOpen = false; return; }
    if (uiState.dialogActive || uiState.paused || uiState.puzzleOpen || !mapAvailable(mapVisible.value)) return;
    uiState.notebookOpen = false;
    uiState.mapOpen = true;
}

function hint () {
    if (uiState.dialogActive || uiState.paused || uiState.puzzleOpen) return;   // ignored during a dialog
    bus.emit('hint:request');
}
function highlight () {
    if (uiState.dialogActive || uiState.paused || uiState.puzzleOpen) return;
    bus.emit('highlight:all');
}
function onKey (e: KeyboardEvent) {
    if (uiState.screen !== 'game' || uiState.paused) return;
    if (e.code === 'Space' && !uiState.dialogActive && !uiState.notebookOpen && !uiState.mapOpen &&
        !(e.target instanceof HTMLElement && e.target.closest('button, input, select'))) { e.preventDefault(); highlight(); }
    if (e.code === 'KeyB') notebook();
    if (e.code === 'KeyM') cityMap();
}
onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => { window.removeEventListener('keydown', onKey); offClue(); offMode(); });
</script>

<template>
    <div class="hud">
        <!-- Индикатор деталей Часов (ClockIndicator) скрыт: в игре не используется. -->
        <div class="buttons hud-tray" :class="{ rails: stageRect.rails, 'compact-rails': stageRect.compactRails }">
            <template v-if="!uiState.puzzleOpen">
                <button v-if="spitzVisible" class="btn brass-button" data-test="hint" :title="t('ui.hint')" :aria-label="t('ui.hint')" @click="hint">
                    <span class="hint-medallion">
                        <img class="hint-portrait" :src="`${art}/portraits/portrait_spitz.png`" alt="" />
                        <img :src="`${art}/ui/hud_hint_frame.png`" alt="" />
                    </span>
                </button>
                <button v-if="notebookVisible" class="btn brass-button label" data-test="notebook-btn" :title="tip('ui.notebook', 'B')" :aria-label="t('ui.notebook')" :aria-pressed="uiState.notebookOpen" @click="notebook">
                    <img v-if="compactIcons" :src="`${art}/ui/hud_notebook.png`" alt="" />
                    <template v-else>{{ t('ui.notebook') }}</template><i v-if="uiState.notebookNew" class="dot" />
                </button>
                <button v-if="mapVisible" class="btn brass-button label" data-test="map-btn" :title="tip('ui.map', 'M')" :aria-label="t('ui.map')" :aria-pressed="uiState.mapOpen" @click="cityMap">
                    <img v-if="compactIcons" :src="`${art}/ui/hud_map.png`" alt="" />
                    <template v-else>{{ t('ui.map') }}</template>
                </button>
                <button class="btn brass-button" data-test="highlight" :title="tip('ui.highlight', 'Пробел')" :aria-label="t('ui.highlight')" @click="highlight">
                    <img :src="`${art}/ui/hud_highlight.png`" alt="" />
                </button>
            </template>
            <button class="btn brass-button" data-test="pause" :title="tip('ui.pause', 'Esc')" :aria-label="t('ui.pause')" @click="emit('pause')">
                <img :src="`${art}/ui/hud_pause.png`" alt="" />
            </button>
        </div>
        <div v-if="uiState.playAs === 'spitz'" class="spitz-bar" data-test="spitz-bar">
            <button class="btn brass-button wide" data-test="spitz-bark" @click="bus.emit('spitz:bark')">{{ t('ui.spitz.bark') }}</button>
        </div>
        <div v-if="uiState.checkpointVisible" class="checkpoint" data-test="checkpoint">❄</div>
    </div>
</template>

<style scoped>
.hud { position: absolute; inset: 0; pointer-events: none; }
.buttons { right: var(--ui-edge); }
.btn { --button-size: 54px; --button-inline-inset: var(--button-inset); display: grid; place-items: center; width: max(var(--button-size), var(--min-touch, 0px)); height: max(var(--button-size), var(--min-touch, 0px)); padding: 0; }
/* Значок растёт вместе с кнопкой: на телефоне кнопка увеличена до 44 CSS px, и значок не остаётся крошечным. */
.btn { --icon: clamp(42px, calc(var(--min-touch, 0px) * .58), 96px); }
.btn img { display: block; width: var(--icon); height: var(--icon); object-fit: contain; pointer-events: none; }
.hint-medallion { display: grid; place-items: center; pointer-events: none; }
.hint-medallion img { grid-area: 1 / 1; }
.hint-medallion .hint-portrait { width: 68%; height: 68%; border-radius: 50%; }
.btn.label { --button-inline-inset: 0px; width: auto; padding: 0 16px; font-size: max(25px, calc(var(--min-touch) / 4)); }
/* Широкий телефон: столбик кнопок в правом поле (stage.ts `railsFit`), сцена свободна. */
.buttons.rails { right: calc((var(--ox) - max(54px, var(--min-touch, 0px)) - 2 * var(--ui-space-12) - 2px) / 2); flex-direction: column; }
.buttons.rails .btn.label { --button-inline-inset: var(--button-inset); width: max(var(--button-size), var(--min-touch, 0px)); padding: 0; }
.buttons.compact-rails { --target: max(54px, var(--min-touch)); display: grid; grid-template-columns: repeat(2, var(--target)); right: calc((var(--ox) - 2 * var(--target) - 38px) / 2); }
.btn.label:has(img) { --button-inline-inset: var(--button-inset); width: max(var(--button-size), var(--min-touch, 0px)); padding: 0; }
.spitz-bar { position: absolute; left: 50%; bottom: var(--ui-bottom); transform: translateX(-50%); display: flex; gap: var(--ui-space-12); pointer-events: auto; }
.btn.wide { --button-inline-inset: 0px; width: auto; padding: 0 24px; font-size: max(30px, calc(var(--min-touch) / 4)); }
.dot { position: absolute; right: 7px; top: calc(var(--button-inset) + 7px); width: 10px; height: 10px; border: 1px solid var(--ui-cream); border-radius: 50%; background: var(--ui-gold); box-shadow: 0 0 8px #f4bd6f; }
.checkpoint { position: absolute; right: var(--ui-edge); bottom: var(--ui-bottom); font-size: 64px; color: var(--ui-cream); text-shadow: 0 0 14px var(--ui-brass); animation: spin 1.5s linear; }
@keyframes spin { from { transform: rotate(0deg); opacity: 0; } 20% { opacity: 1; } to { transform: rotate(180deg); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .checkpoint { animation: none; } }
</style>
