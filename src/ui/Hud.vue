<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';
import ClockIndicator from './ClockIndicator.vue';
import { mapAvailable } from '../game/controller';

const art = `${import.meta.env.BASE_URL}assets/img`;
const emit = defineEmits<{ pause: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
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
        <div class="buttons hud-tray">
            <template v-if="!uiState.puzzleOpen">
                <button v-if="spitzVisible" class="btn brass-button" data-test="hint" :title="t('ui.hint')" :aria-label="t('ui.hint')" @click="hint">
                    <img :src="`${art}/portraits/portrait_spitz.png`" alt="" />
                </button>
                <button v-if="notebookVisible" class="btn brass-button label" data-test="notebook-btn" :aria-pressed="uiState.notebookOpen" @click="notebook">
                    {{ t('ui.notebook') }}<i v-if="uiState.notebookNew" class="dot" />
                </button>
                <button v-if="mapVisible" class="btn brass-button label" data-test="map-btn" :aria-pressed="uiState.mapOpen" @click="cityMap">{{ t('ui.map') }}</button>
                <button class="btn brass-button" data-test="highlight" :title="t('ui.highlight')" :aria-label="t('ui.highlight')" @click="highlight">
                    <img :src="`${art}/ui/hud_highlight.png`" alt="" />
                </button>
            </template>
            <button class="btn brass-button" data-test="pause" :title="t('ui.pause')" :aria-label="t('ui.pause')" @click="emit('pause')">
                <img :src="`${art}/ui/cursor_gear.png`" alt="" />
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
.btn img { display: block; width: 42px; height: 42px; object-fit: contain; pointer-events: none; }
.btn[data-test='pause'] img { width: 32px; height: 32px; }
.btn.label { --button-inline-inset: 0px; width: auto; padding: 0 16px; font-size: max(25px, calc(var(--min-touch) / 4)); }
.spitz-bar { position: absolute; left: 50%; bottom: var(--ui-edge); transform: translateX(-50%); display: flex; gap: var(--ui-space-12); pointer-events: auto; }
.btn.wide { --button-inline-inset: 0px; width: auto; padding: 0 24px; font-size: max(30px, calc(var(--min-touch) / 4)); }
.dot { position: absolute; right: 7px; top: calc(var(--button-inset) + 7px); width: 10px; height: 10px; border: 1px solid var(--ui-cream); border-radius: 50%; background: var(--ui-gold); box-shadow: 0 0 8px #f4bd6f; }
.checkpoint { position: absolute; right: var(--ui-edge); bottom: var(--ui-edge); font-size: 64px; color: var(--ui-cream); text-shadow: 0 0 14px var(--ui-brass); animation: spin 1.5s linear; }
@keyframes spin { from { transform: rotate(0deg); opacity: 0; } 20% { opacity: 1; } to { transform: rotate(180deg); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .checkpoint { animation: none; } }
</style>
