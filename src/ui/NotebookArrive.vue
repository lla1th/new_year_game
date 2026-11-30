<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { uiState } from './uiState';

/** Журнал хранителя «улетает» на кнопку 📓 (0,6 с), подпись; по окончании — `notebook:arrived`. */
const t = (k: string) => getGameData()!.texts.t(k);
const phase = ref<'off' | 'show' | 'fly'>('off');
const timers: ReturnType<typeof setTimeout>[] = [];

const off = bus.on('notebook:arrive', () => {
    phase.value = 'show';
    timers.push(setTimeout(() => { phase.value = 'fly'; }, 1400));
    timers.push(setTimeout(() => {
        phase.value = 'off';
        uiState.notebookNew = true;
        bus.emit('notebook:arrived');
    }, 2000));
});
onUnmounted(() => { off(); timers.forEach(clearTimeout); });
</script>

<template>
    <div v-if="phase !== 'off'" class="arrive-layer" data-test="notebook-arrive">
        <div class="book" :class="phase">📓</div>
        <p v-if="phase === 'show'" class="cap">{{ t('ui.notebook.arrive') }}</p>
    </div>
</template>

<style scoped>
.arrive-layer { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
.book { font-size: 200px; transition: transform .6s ease-in, opacity .6s ease-in; }
.book.fly { transform: translate(780px, -440px) scale(.25); opacity: .2; }
.cap { font: 42px Georgia, serif; color: #fff; background: rgba(0, 0, 0, .6); padding: 12px 28px; border-radius: 12px; }
</style>
