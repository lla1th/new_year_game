<script setup lang="ts">
import { ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import SettingsPanel from './SettingsPanel.vue';

const emit = defineEmits<{ resume: []; toMenu: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
const view = ref<'main' | 'settings'>('main');
</script>

<template>
    <div class="ui-scrim" data-test="pause-menu">
        <div v-if="view === 'main'" class="box brass-panel">
            <h2 class="panel-title">{{ t('ui.pause.title') }}</h2>
            <button class="brass-button primary" data-test="pause-resume" @click="emit('resume')">{{ t('ui.pause.resume') }}</button>
            <button class="brass-button" data-test="pause-settings" @click="view = 'settings'">{{ t('ui.pause.settings') }}</button>
            <button class="brass-button secondary" data-test="pause-menu-btn" @click="emit('toMenu')">{{ t('ui.pause.toMenu') }}</button>
        </div>
        <SettingsPanel v-else @back="view = 'main'" />
    </div>
</template>

<style scoped>
.box { display: grid; width: 488px; gap: var(--ui-space-12); padding: var(--ui-space-48) var(--ui-space-64); }
h2 { margin-bottom: var(--ui-space-12); }
button { font-size: max(31px, calc(var(--min-touch) / 3.8)); }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .box { width: min(1000px, 100%); padding: 24px 40px; }
}
</style>
