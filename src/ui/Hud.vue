<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';
import ClockIndicator from './ClockIndicator.vue';
import { mapAvailable } from '../game/controller';
import { stageRect } from './stage';

const art = `${import.meta.env.BASE_URL}assets/img`;
const emit = defineEmits<{ pause: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
/** На ПК в подсказке кнопки — клавиша; на телефоне подсказок при наведении нет, клавиш тоже. */
const finePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;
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
        <ClockIndicator v-if="!uiState.puzzleOpen" />
        <div class="buttons hud-tray" :class="{ rails: stageRect.rails }">
            <template v-if="!uiState.puzzleOpen">
                <button v-if="spitzVisible" class="btn brass-button" data-test="hint" :title="t('ui.hint')" :aria-label="t('ui.hint')" @click="hint">
                    <img :src="`${art}/portraits/portrait_spitz.png`" alt="" />
                </button>
                <button v-if="notebookVisible" class="btn brass-button label" data-test="notebook-btn" :title="tip('ui.notebook', 'B')" :aria-label="t('ui.notebook')" :aria-pressed="uiState.notebookOpen" @click="notebook">
                    <!-- В узком столбике (телефон) — значок; временный векторный, рисованный — docs/UI_CHATGPT.md. -->
                    <svg v-if="stageRect.rails" class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h11a3 3 0 0 1 3 3v15H7a2 2 0 0 1-2-2zm2 14v2h10v-2zM9 7v2h7V7zm0 4v2h5v-2z" /></svg>
                    <template v-else>{{ t('ui.notebook') }}</template><i v-if="uiState.notebookNew" class="dot" />
                </button>
                <button v-if="mapVisible" class="btn brass-button label" data-test="map-btn" :title="tip('ui.map', 'M')" :aria-label="t('ui.map')" :aria-pressed="uiState.mapOpen" @click="cityMap">
                    <svg v-if="stageRect.rails" class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5 8.5 3l7 2.5L21 3v15.5L15.5 21l-7-2.5L3 21zM9.5 5.3v11.4l5 1.8V7.1z" /></svg>
                    <template v-else>{{ t('ui.map') }}</template>
                </button>
                <button class="btn brass-button" data-test="highlight" :title="tip('ui.highlight', 'Пробел')" :aria-label="t('ui.highlight')" @click="highlight">
                    <img :src="`${art}/ui/hud_highlight.png`" alt="" />
                </button>
            </template>
            <button class="btn brass-button" data-test="pause" :title="tip('ui.pause', 'Esc')" :aria-label="t('ui.pause')" @click="emit('pause')">
                <!-- Временная векторная шестерёнка (чёткая на любом экране); рисованный значок — docs/UI_CHATGPT.md. -->
                <svg class="gear" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 2h3.4l.5 2.6c.6.2 1.2.5 1.7.9l2.5-.9 1.7 2.9-2 1.8c.1.6.1 1.2 0 1.8l2 1.8-1.7 2.9-2.5-.9c-.5.4-1.1.7-1.7.9l-.5 2.6h-3.4l-.5-2.6c-.6-.2-1.2-.5-1.7-.9l-2.5.9-1.7-2.9 2-1.8a6 6 0 0 1 0-1.8l-2-1.8 1.7-2.9 2.5.9c.5-.4 1.1-.7 1.7-.9zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z" transform="translate(0 1.5) scale(1 .92)" /></svg>
            </button>
        </div>
        <div v-if="uiState.playAs === 'spitz'" class="spitz-bar" data-test="spitz-bar">
            <button class="btn brass-button wide" data-test="spitz-skip" @click="bus.emit('spitz:skip')">{{ t('ui.spitz.skip') }}</button>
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
.btn .gear { width: calc(var(--icon) * .86); height: calc(var(--icon) * .86); fill: var(--ui-gold); filter: drop-shadow(0 2px 1px #1c0d14); pointer-events: none; }
.btn.label { --button-inline-inset: 0px; width: auto; padding: 0 16px; font-size: max(25px, calc(var(--min-touch) / 4)); }
.btn .glyph { width: calc(var(--icon) * .8); height: calc(var(--icon) * .8); fill: var(--ui-gold); pointer-events: none; }
.btn[aria-pressed='true'] .glyph { fill: var(--ui-ink); }
/* Широкий телефон: столбик кнопок в правом поле (stage.ts `railsFit`), сцена свободна. */
.buttons.rails { right: calc((var(--ox) - max(54px, var(--min-touch, 0px)) - 2 * var(--ui-space-12) - 2px) / 2); flex-direction: column; }
.buttons.rails .btn.label { --button-inline-inset: var(--button-inset); width: max(var(--button-size), var(--min-touch, 0px)); padding: 0; }
.spitz-bar { position: absolute; left: 50%; bottom: var(--ui-edge); transform: translateX(-50%); display: flex; gap: var(--ui-space-12); pointer-events: auto; }
.btn.wide { --button-inline-inset: 0px; width: auto; padding: 0 24px; font-size: max(30px, calc(var(--min-touch) / 4)); }
.dot { position: absolute; right: 7px; top: calc(var(--button-inset) + 7px); width: 10px; height: 10px; border: 1px solid var(--ui-cream); border-radius: 50%; background: var(--ui-gold); box-shadow: 0 0 8px #f4bd6f; }
.checkpoint { position: absolute; right: var(--ui-edge); bottom: var(--ui-edge); font-size: 64px; color: var(--ui-cream); text-shadow: 0 0 14px var(--ui-brass); animation: spin 1.5s linear; }
@keyframes spin { from { transform: rotate(0deg); opacity: 0; } 20% { opacity: 1; } to { transform: rotate(180deg); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .checkpoint { animation: none; } }
</style>
