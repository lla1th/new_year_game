<script setup lang="ts">
import { computed, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { loadGame } from '../state/SaveService';
import SettingsPanel from './SettingsPanel.vue';

const emit = defineEmits<{ start: []; continue: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);

const save = ref(loadGame());
const view = ref<'main' | 'confirm' | 'settings'>('main');
const flakes = Array.from({ length: 60 }, (_, i) => ({
    left: `${(i * 37) % 100}%`, delay: `${-(i * 0.73) % 10}s`, duration: `${7 + (i % 5) * 1.5}s`, size: `${6 + (i % 4) * 3}px`,
}));
const canContinue = computed(() => save.value !== null);

function onStart () {
    if (save.value) view.value = 'confirm';
    else emit('start');
}
</script>

<template>
    <div class="menu" data-test="main-menu">
        <div class="snow"><i v-for="(f, i) in flakes" :key="i" :style="{ left: f.left, animationDelay: f.delay, animationDuration: f.duration, width: f.size, height: f.size }" /></div>
        <h1>{{ t('ui.title') }}</h1>
        <div v-if="view === 'main'" class="buttons">
            <button class="brass-button" data-test="menu-start" @click="onStart">{{ t('ui.menu.start') }}</button>
            <button class="brass-button" v-if="canContinue" data-test="menu-continue" @click="emit('continue')">{{ t('ui.menu.continue') }}</button>
            <button class="brass-button" data-test="menu-settings" @click="view = 'settings'">{{ t('ui.menu.settings') }}</button>
        </div>
        <div v-else-if="view === 'confirm'" class="buttons">
            <p>{{ t('ui.menu.confirmRestart') }}</p>
            <button class="brass-button" data-test="confirm-yes" @click="emit('start')">{{ t('ui.yes') }}</button>
            <button class="brass-button" data-test="confirm-no" @click="view = 'main'">{{ t('ui.no') }}</button>
        </div>
        <SettingsPanel v-else @back="view = 'main'" />
    </div>
</template>

<style scoped>
.menu { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 48px; background: #101b37 url('/assets/img/ui/logo_bg.png') center / cover no-repeat; color: var(--ui-cream); pointer-events: auto; overflow: hidden; font-family: var(--ui-serif); }
.snow { position: absolute; inset: 0; pointer-events: none; }
.snow i { position: absolute; top: -20px; border-radius: 50%; background: #fff; opacity: .48; animation: fall linear infinite; }
@keyframes fall { to { transform: translateY(1120px); } }
@media (prefers-reduced-motion: reduce) { .snow { display: none; } }
h1 { position: relative; margin: 0; font-size: 104px; line-height: 1.05; color: #ffe4a6; text-shadow: 0 4px 0 #794221, 0 8px 18px #090e27, 0 0 42px #121e3a; }
.buttons { position: relative; display: flex; flex-direction: column; gap: 20px; align-items: center; }
.buttons p { font-size: 40px; margin: 0 0 12px; text-shadow: 0 2px 6px #030816, 0 0 18px #030816; }
button { min-width: 430px; font: bold 38px var(--ui-serif); padding: 16px 32px; }
</style>
