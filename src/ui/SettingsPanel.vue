<script setup lang="ts">
import { getGameData } from '../game/data/gameData';
import { saveSettings } from '../state/SaveService';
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
        <h2 class="panel-title">{{ t('ui.settings.title') }}</h2>
        <div class="options">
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
        <button class="big brass-button secondary" data-test="settings-back" @click="emit('back')">{{ t('ui.back') }}</button>
    </div>
</template>

<style scoped>
.panel { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: var(--ui-space-32); width: 1160px; padding: var(--ui-space-48) var(--ui-space-64); font-size: max(34px, calc(var(--min-touch) / 3.7)); pointer-events: auto; }
.options { min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-color: var(--ui-brass) var(--ui-panel); padding-inline: var(--ui-space-12); }
.row { display: flex; align-items: center; gap: var(--ui-space-20); min-height: 74px; padding-block: 14px; border-top: 1px solid #c8985252; }
.row > span { flex: 1; }
input[type=range] { width: 380px; height: max(42px, var(--min-touch)); margin: 0; accent-color: var(--ui-gold); }
b { width: 100px; color: var(--ui-gold); text-align: right; font-variant-numeric: tabular-nums; }
.seg { display: flex; gap: var(--ui-space-12); }
.seg button, .fullscreen, .big { --button-size: 54px; font-size: max(28px, calc(var(--min-touch) / 4)); }
.fullscreen { min-width: max(124px, var(--min-touch)); }
.big { justify-self: center; min-width: 212px; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .panel { width: min(1680px, 100%); padding: 24px 32px; gap: 16px; font-size: var(--mobile-text); }
    .row { flex-wrap: wrap; gap: 16px; padding-block: 8px; }
    .row > span { min-width: 210px; }
    input[type=range] { flex: 1 1 280px; min-width: 180px; }
    b { width: auto; }
    .seg { flex: 1 1 auto; flex-wrap: wrap; }
    .seg button { flex: 1 1 auto; }
    .big { width: min(480px, 100%); }
}
</style>
