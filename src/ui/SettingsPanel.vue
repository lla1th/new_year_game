<script setup lang="ts">
import { getGameData } from '../game/data/gameData';
import { saveSettings } from '../state/SaveService';
import CloseButton from './CloseButton.vue';
import { vGameScroll } from './gameScroll';
import { fullscreenSupported, setFullscreen } from './fullscreen';
import { uiState } from './uiState';
import type { TextSpeed } from './typewriter';

const emit = defineEmits<{ back: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
const speeds: TextSpeed[] = ['slow', 'normal', 'fast'];
const fsSupported = fullscreenSupported();

/** Settings are saved immediately on every change. */
function save () {
    saveSettings({ ...uiState.settings });
}
function setVolume (key: 'musicVolume' | 'sfxVolume', e: Event) {
    uiState.settings[key] = Number((e.target as HTMLInputElement).value);
    save();
}
function setSpeed (s: TextSpeed) {
    uiState.settings.textSpeed = s;
    save();
}
async function toggleFullscreen () {
    const on = !uiState.settings.fullscreen;
    uiState.settings.fullscreen = on;
    save();
    await setFullscreen(on);
}
</script>

<template>
    <div class="panel brass-panel" data-test="settings">
        <CloseButton class="corner" :label="t('ui.back')" data-test="settings-close" @click="emit('back')" />
        <h2 class="panel-title">{{ t('ui.settings.title') }}</h2>
        <div v-game-scroll.outside class="options">
            <label class="row">
                <span>{{ t('ui.settings.music') }}</span>
                <input type="range" min="0" max="100" :value="uiState.settings.musicVolume" data-test="music" @input="setVolume('musicVolume', $event)" />
                <b aria-hidden="true">{{ uiState.settings.musicVolume }}%</b>
            </label>
            <label class="row">
                <span>{{ t('ui.settings.sfx') }}</span>
                <input type="range" min="0" max="100" :value="uiState.settings.sfxVolume" data-test="sfx" @input="setVolume('sfxVolume', $event)" />
                <b aria-hidden="true">{{ uiState.settings.sfxVolume }}%</b>
            </label>
            <div class="row">
                <span>{{ t('ui.settings.textSpeed') }}</span>
                <div class="seg" role="group" :aria-label="t('ui.settings.textSpeed')">
                    <button class="brass-button" v-for="s in speeds" :key="s" :aria-pressed="uiState.settings.textSpeed === s" :data-test="`speed-${s}`" @click="setSpeed(s)">
                        {{ t(`ui.settings.${s}`) }}
                    </button>
                </div>
            </div>
            <div v-if="fsSupported" class="row">
                <span>{{ t('ui.settings.fullscreen') }}</span>
                <button class="brass-button fullscreen" :aria-label="t('ui.settings.fullscreen')" :aria-pressed="uiState.settings.fullscreen" data-test="fullscreen" @click="toggleFullscreen">
                    {{ uiState.settings.fullscreen ? t('ui.on') : t('ui.off') }}
                </button>
            </div>
        </div>
        <button class="big brass-button" data-test="settings-back" @click="emit('back')">{{ t('ui.back') }}</button>
    </div>
</template>

<style scoped>
.panel { position: relative; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: var(--ui-space-32); width: 1208px; padding: 64px 80px; font-size: 32px; pointer-events: auto; }
.options { min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
.row { display: grid; grid-template-columns: 380px minmax(0, 1fr) auto; align-items: center; gap: var(--ui-space-24); min-height: 96px; border-top: 2px solid #c8985250; font-weight: 600; }
input[type=range] { width: 100%; min-width: 0; height: max(48px, var(--min-touch)); margin: 0; }
b { width: 3em; color: var(--ui-gold); text-align: right; font-variant-numeric: tabular-nums; }
.seg { grid-column: 2 / -1; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--ui-space-16); padding: 6px; }
.seg button, .fullscreen, .big { font-size: max(28px, calc(var(--min-touch) / 3)); }
.seg button { padding-inline: 8px; }
.fullscreen { grid-column: 2 / -1; justify-self: end; width: max(200px, calc(var(--min-touch) * 1.5)); margin-right: 6px; }
.big { justify-self: center; width: 400px; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .panel { width: min(calc(620 * var(--css)), 100%); gap: calc(6 * var(--css)); padding: calc(22 * var(--css)) calc(32 * var(--css)) calc(26 * var(--css)); font-size: calc(16 * var(--css)); }
    .row { grid-template-columns: minmax(0, 30%) minmax(0, 1fr) auto; gap: calc(12 * var(--css)); min-height: calc(54 * var(--css)); }
    .seg { gap: calc(8 * var(--css)); }
    .seg button { font-size: calc(15 * var(--css)); }
    .big { width: calc(200 * var(--css)); font-size: calc(16 * var(--css)); }
}
</style>
