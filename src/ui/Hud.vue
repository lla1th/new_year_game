<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';
import { mapAvailable } from '../game/controller';
import { stageRect } from './stage';

const art = `${import.meta.env.BASE_URL}assets/img`;
const emit = defineEmits<{ pause: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
/** На ПК в подсказке кнопки — клавиша; на телефоне подсказок при наведении нет, клавиш тоже. */
const finePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;
const tip = (k: string, key: string) => (finePointer ? `${t(k)} (${key})` : t(k));
const highlightVisible = computed(() => !uiState.puzzleOpen || uiState.activePuzzle === 'P-DUEL');
const spitzVisible = computed(() => gameState.hasFlag('HOME_SPITZ_FREED'));
const notebookVisible = computed(() => gameState.hasFlag('HOME_NOTEBOOK_GOT'));
const mapVisible = computed(() => !gameState.holidayWalk && gameState.hasFlag('SQUARE_REACHED'));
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
    if (uiState.dialogActive || uiState.paused || !highlightVisible.value) return;
    bus.emit(uiState.puzzleOpen ? 'puzzle:highlight' : 'highlight:all');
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
        <nav
            class="buttons" data-test="hud"
            :class="{ rails: stageRect.rails, 'compact-rails': stageRect.compactRails, phone: stageRect.bag, solo: uiState.puzzleOpen, away: stageRect.bag && uiState.dialogActive }"
        >
            <template v-if="!uiState.puzzleOpen">
                <button v-if="spitzVisible" class="btn brass-button round" data-test="hint" :aria-label="t('ui.hint')" @click="hint">
                    <span class="hint-medallion">
                        <img class="hint-portrait" :src="`${art}/portraits/portrait_spitz.png`" alt="" />
                        <img :src="`${art}/ui/hud_hint_frame.png`" alt="" />
                    </span>
                    <span class="tip" aria-hidden="true">{{ t('ui.hint') }}</span>
                </button>
                <button v-if="notebookVisible" class="btn brass-button round" data-test="notebook-btn" :aria-label="t('ui.notebook')" :aria-pressed="uiState.notebookOpen" @click="notebook">
                    <img :src="`${art}/ui/hud_notebook.png`" alt="" /><i v-if="uiState.notebookNew" class="dot" />
                    <span class="tip" aria-hidden="true">{{ tip('ui.notebook', 'B') }}</span>
                </button>
                <button v-if="mapVisible" class="btn brass-button round" data-test="map-btn" :aria-label="t('ui.map')" :aria-pressed="uiState.mapOpen" @click="cityMap">
                    <img :src="`${art}/ui/hud_map.png`" alt="" />
                    <span class="tip" aria-hidden="true">{{ tip('ui.map', 'M') }}</span>
                </button>
            </template>
            <button v-if="highlightVisible" class="btn brass-button round" data-test="highlight" :aria-label="t('ui.highlight')" @click="highlight">
                <img :src="`${art}/ui/hud_highlight.png`" alt="" />
                <span class="tip" aria-hidden="true">{{ tip('ui.highlight', 'Пробел') }}</span>
            </button>
            <button class="btn brass-button round" data-test="pause" :aria-label="t('ui.pause')" @click="emit('pause')">
                <img :src="`${art}/ui/hud_pause.png`" alt="" />
                <span class="tip" aria-hidden="true">{{ tip('ui.pause', 'Esc') }}</span>
            </button>
        </nav>
        <div v-if="uiState.playAs === 'spitz'" class="spitz-bar" data-test="spitz-bar">
            <button class="wide brass-button" data-test="spitz-bark" @click="bus.emit('spitz:bark')"><img :src="`${art}/ui/hud_bark.webp`" alt="" />{{ t('ui.spitz.bark') }}</button>
        </div>
        <div v-if="uiState.checkpointVisible" class="checkpoint" data-test="checkpoint"><img :src="`${art}/ui/ui_checkpoint.webp`" alt="" /></div>
    </div>
</template>

<style scoped>
.hud { position: absolute; inset: 0; pointer-events: none; }
.buttons { position: absolute; top: var(--ui-space-32); right: var(--ui-edge); display: flex; gap: var(--ui-space-16); pointer-events: auto; transition: opacity .2s; }
.btn { --art: calc((max(var(--button-size), var(--min-touch, 0px)) - 2 * var(--button-inset)) * .7); }
.btn img { display: block; width: var(--art); height: var(--art); object-fit: contain; pointer-events: none; }
.hint-medallion { --art: calc((max(var(--button-size), var(--min-touch, 0px)) - 2 * var(--button-inset)) * .9); display: grid; place-items: center; pointer-events: none; }
.hint-medallion img { grid-area: 1 / 1; }
.hint-medallion .hint-portrait { width: 68%; height: 68%; border-radius: 50%; transform: translateY(-9%); }
/* Подпись — только при наведении мышью. */
.tip { position: absolute; z-index: 1; top: calc(100% + 12px); right: 0; padding: 8px 16px; border: 2px solid var(--ui-brass); border-radius: 8px; background: var(--ui-panel); color: var(--ui-cream); font-size: 24px; font-weight: 600; white-space: nowrap; opacity: 0; transition: opacity .12s; pointer-events: none; }
@media (hover: hover) and (pointer: fine) { .btn:is(:hover, :focus-visible) .tip { opacity: 1; } }
/* Широкий экран: столбик кнопок посередине правого поля (stage.ts `railsFit`), сцена свободна. */
.buttons.rails { right: calc((var(--ox) - max(80px, var(--min-touch, 0px))) / 2); flex-direction: column; }
.buttons.rails .tip, .buttons.solo [data-test="highlight"] .tip { top: 50%; right: calc(100% + 12px); transform: translateY(-50%); }
.buttons.compact-rails { --target: max(80px, var(--min-touch)); display: grid; grid-template-columns: repeat(2, var(--target)); right: calc((var(--ox) - 2 * var(--target) - 16px) / 2); }
/* iPhone: столбик у правого края поверх сцены. Кнопка видна в 40 точек, нажимается в 50 — поэтому зазора нет. */
.buttons.phone { top: calc((100% - var(--home, 0px)) / 2); right: calc(-3 * var(--css)); flex-direction: column; gap: 0; transform: translateY(-50%); }
.buttons.phone .btn { --button-size: calc(50 * var(--css)); --button-inset: calc(5 * var(--css)); }
.buttons.phone.solo { top: var(--ui-edge); transform: none; }
/* В дуэли лупа под паузой, чтобы не перекрывать крестик на сцене. */
.buttons.solo:not(.compact-rails) { flex-direction: column-reverse; }
.buttons.phone.away { opacity: 0; }
.spitz-bar { position: absolute; left: 50%; bottom: var(--ui-bottom); transform: translateX(-50%); display: flex; gap: var(--ui-space-16); pointer-events: auto; }
.wide { --button-size: 72px; display: flex; align-items: center; gap: var(--ui-space-16); padding-inline: var(--ui-space-32); font-size: max(32px, calc(var(--min-touch) / 2.75)); }
.wide img { height: 1.9em; margin-block: -.4em; pointer-events: none; }
.dot { position: absolute; right: calc(var(--button-inset) + 4%); top: calc(var(--button-inset) + 4%); width: 20%; height: 20%; border: 2px solid var(--ui-cream); border-radius: 50%; background: #d8434f; box-shadow: 0 0 8px #f4bd6f; }
.checkpoint { position: absolute; right: var(--ui-edge); bottom: var(--ui-bottom); width: 72px; filter: drop-shadow(0 0 8px var(--ui-brass)); animation: spin 1.5s linear; }
.checkpoint img { display: block; width: 100%; }
@keyframes spin { from { transform: rotate(0deg); opacity: 0; } 20% { opacity: 1; } to { transform: rotate(180deg); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .checkpoint { animation: none; } }
</style>
