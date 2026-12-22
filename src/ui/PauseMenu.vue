<script setup lang="ts">
import { ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import CloseButton from './CloseButton.vue';
import SettingsPanel from './SettingsPanel.vue';

const emit = defineEmits<{ resume: []; toMenu: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
const view = ref<'main' | 'settings'>('main');
</script>

<template>
    <div class="ui-scrim" data-test="pause-menu">
        <div v-if="view === 'main'" class="box brass-panel">
            <CloseButton class="corner" :label="t('ui.pause.resume')" data-test="pause-close" @click="emit('resume')" />
            <h2 class="panel-title">{{ t('ui.pause.title') }}</h2>
            <button class="brass-button primary" data-test="pause-resume" @click="emit('resume')">{{ t('ui.pause.resume') }}</button>
            <button class="brass-button" data-test="pause-settings" @click="view = 'settings'">{{ t('ui.pause.settings') }}</button>
            <button class="brass-button" data-test="pause-menu-btn" @click="emit('toMenu')">{{ t('ui.pause.toMenu') }}</button>
        </div>
        <SettingsPanel v-else @back="view = 'main'" />
    </div>
</template>

<style scoped>
.box { position: relative; display: grid; width: 746px; gap: var(--ui-space-24); padding: 64px 76px 76px; }
h2 { margin-bottom: var(--ui-space-16); }
.box > button:not(.corner) { --button-size: 72px; font-size: max(32px, calc(var(--min-touch) / 2.75)); }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .box { width: min(calc(420 * var(--css)), 100%); gap: calc(10 * var(--css)); padding: calc(22 * var(--css)) calc(40 * var(--css)) calc(30 * var(--css)); }
    h2 { margin-bottom: calc(6 * var(--css)); }
}
</style>
