<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';
import ClockIndicator from './ClockIndicator.vue';
import { mapAvailable } from '../game/controller';

const emit = defineEmits<{ pause: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
const spitzVisible = computed(() => gameState.hasFlag('HOME_SPITZ_FREED'));
const notebookVisible = computed(() => true);   // Блокнот у Ксюши с самого начала игры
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
            <button v-if="spitzVisible" class="btn" data-test="hint" :title="t('ui.hint')" @click="hint">🐕</button>
            <button v-if="notebookVisible" class="btn nb" data-test="notebook-btn" :title="t('ui.notebook')" @click="notebook">📓<i v-if="uiState.notebookNew" class="dot" /></button>
            <button v-if="mapVisible" class="btn" data-test="map-btn" :title="t('ui.map')" @click="cityMap">🗺</button>
            <button class="btn" data-test="highlight" :title="t('ui.highlight')" @click="highlight">🔍</button>
            <button class="btn" data-test="pause" :title="t('ui.pause')" @click="emit('pause')">⚙</button>
        </div>
        <div v-if="uiState.playAs === 'spitz'" class="spitz-bar" data-test="spitz-bar">
            <button class="btn wide" data-test="spitz-bark" @click="bus.emit('spitz:bark')">🐕 {{ t('ui.spitz.bark') }}</button>
            <button v-if="uiState.spitzCanReset" class="btn wide" data-test="spitz-reset" @click="bus.emit('spitz:reset')">↺ {{ t('ui.spitz.reset') }}</button>
        </div>
        <div v-if="uiState.checkpointVisible" class="checkpoint" data-test="checkpoint">❄</div>
    </div>
</template>

<style scoped>
.hud { position: absolute; inset: 0; pointer-events: none; }
.buttons { position: absolute; right: 24px; top: 24px; display: flex; gap: 16px; pointer-events: auto; }
.btn { width: max(96px, var(--min-touch, 0px)); height: max(96px, var(--min-touch, 0px)); font-size: 52px; border-radius: 20px; border: 4px solid #f3e3b5; background: rgba(20, 24, 48, .8); color: #fff; cursor: pointer; padding: 0; }
.btn:hover { background: rgba(60, 70, 130, .9); }
.nb { position: relative; }
.spitz-bar { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); display: flex; gap: 24px; pointer-events: auto; }
.btn.wide { width: auto; padding: 0 36px; font-size: 40px; }
.dot { position: absolute; right: 8px; top: 8px; width: 22px; height: 22px; border-radius: 50%; background: #ff5252; }
.checkpoint { position: absolute; right: 32px; bottom: 32px; font-size: 64px; color: #cfefff; text-shadow: 0 0 12px #9cf; animation: spin 1.5s linear; }
@keyframes spin { from { transform: rotate(0deg); opacity: 0; } 20% { opacity: 1; } to { transform: rotate(180deg); opacity: 1; } }
</style>
