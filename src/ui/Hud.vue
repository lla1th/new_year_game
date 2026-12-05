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
const offMode = bus.on('spitz:mode', ({ on, canReset }) => { uiState.playAs = on ? 'spitz' : 'ksyusha'; uiState.spitzCanReset = on && canReset; });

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
    if (uiState.dialogActive || uiState.paused) return;
    bus.emit('highlight:all');
}
function onKey (e: KeyboardEvent) {
    if (uiState.screen !== 'game' || uiState.paused) return;
    if (e.code === 'Space' && !uiState.dialogActive) { e.preventDefault(); highlight(); }
    if (e.code === 'KeyB') notebook();
    if (e.code === 'KeyM') cityMap();
}
onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => { window.removeEventListener('keydown', onKey); offClue(); offMode(); });
</script>

<template>
    <div class="hud">
        <ClockIndicator />
        <div class="buttons">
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
            <button class="btn brass-button" data-test="pause" :title="t('ui.pause')" :aria-label="t('ui.pause')" @click="emit('pause')">
                <img :src="`${art}/ui/cursor_gear.png`" alt="" />
            </button>
        </div>
        <div v-if="uiState.playAs === 'spitz'" class="spitz-bar" data-test="spitz-bar">
            <button class="btn brass-button wide" data-test="spitz-bark" @click="bus.emit('spitz:bark')">{{ t('ui.spitz.bark') }}</button>
            <button v-if="uiState.spitzCanReset" class="btn brass-button wide" data-test="spitz-reset" @click="bus.emit('spitz:reset')">{{ t('ui.spitz.reset') }}</button>
            <button class="btn brass-button wide" data-test="spitz-skip" @click="bus.emit('spitz:skip')">{{ t('ui.spitz.skip') }}</button>
        </div>
        <div v-if="uiState.checkpointVisible" class="checkpoint" data-test="checkpoint">❄</div>
    </div>
</template>

<style scoped>
.hud { position: absolute; inset: 0; pointer-events: none; }
.buttons { position: absolute; right: 24px; top: 24px; display: flex; gap: 8px; padding: 8px; border: 1px solid #c8985285; border-radius: 17px; background: #261620c7; pointer-events: auto; }
.btn { position: relative; display: grid; place-items: center; width: max(72px, var(--min-touch, 0px)); height: max(72px, var(--min-touch, 0px)); padding: 0; }
.btn img { display: block; width: 54px; height: 54px; object-fit: contain; pointer-events: none; }
.btn[data-test='pause'] img { width: 40px; height: 40px; }
.btn.label { width: auto; min-width: max(72px, var(--min-touch, 0px)); padding: 0 16px; font: bold 27px var(--ui-serif); }
.spitz-bar { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); display: flex; gap: 12px; pointer-events: auto; }
.btn.wide { width: auto; padding: 0 28px; font: bold 34px var(--ui-serif); }
.dot { position: absolute; right: 5px; top: 5px; width: 12px; height: 12px; border: 1px solid #fff0cf; border-radius: 50%; background: #db573a; }
.checkpoint { position: absolute; right: 32px; bottom: 32px; font-size: 64px; color: #cfefff; text-shadow: 0 0 12px #9cf; animation: spin 1.5s linear; }
@keyframes spin { from { transform: rotate(0deg); opacity: 0; } 20% { opacity: 1; } to { transform: rotate(180deg); opacity: 1; } }
</style>
