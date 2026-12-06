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
        <h2>{{ t('ui.settings.title') }}</h2>
        <label class="row">
            <span>{{ t('ui.settings.music') }}</span>
            <input type="range" min="0" max="100" :value="uiState.settings.musicVolume" data-test="music" @input="setVolume('musicVolume', $event)" />
            <b>{{ uiState.settings.musicVolume }}</b>
        </label>
        <label class="row">
            <span>{{ t('ui.settings.sfx') }}</span>
            <input type="range" min="0" max="100" :value="uiState.settings.sfxVolume" data-test="sfx" @input="setVolume('sfxVolume', $event)" />
            <b>{{ uiState.settings.sfxVolume }}</b>
        </label>
        <div class="row">
            <span>{{ t('ui.settings.textSpeed') }}</span>
            <div class="seg">
                <button class="brass-button" v-for="s in speeds" :key="s" :class="{ on: uiState.settings.textSpeed === s }" :data-test="`speed-${s}`" @click="setSpeed(s)">
                    {{ t(`ui.settings.${s}`) }}
                </button>
            </div>
        </div>
        <div v-if="fsSupported" class="row">
            <span>{{ t('ui.settings.fullscreen') }}</span>
            <div class="seg">
                <button class="brass-button" :class="{ on: uiState.settings.fullscreen }" data-test="fullscreen" @click="toggleFullscreen">
                    {{ uiState.settings.fullscreen ? t('ui.on') : t('ui.off') }}
                </button>
            </div>
        </div>
        <button class="big brass-button" data-test="settings-back" @click="emit('back')">{{ t('ui.back') }}</button>
    </div>
</template>

<style scoped>
.panel { display: flex; flex-direction: column; gap: 28px; align-items: stretch; min-width: 900px; padding: 48px 64px; font: 32px var(--ui-serif); pointer-events: auto; }
h2 { margin: 0 0 8px; text-align: center; font-size: 48px; color: var(--ui-cream); }
.row { display: flex; align-items: center; gap: 24px; }
.row > span { flex: 1; }
input[type=range] { width: 360px; height: 32px; accent-color: var(--ui-brass); }
b { width: 64px; text-align: right; }
.seg { display: flex; gap: 8px; }
.seg button, .big { font: 30px var(--ui-serif); padding: 10px 24px; }
.seg button.on { background: #f3d9a1; color: var(--ui-ink); }
.big { align-self: center; margin-top: 12px; min-width: 320px; }
</style>
