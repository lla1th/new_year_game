<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { uiState } from './uiState';
import { stageRect } from './stage';

/** Блокнот перемещается к кнопке в HUD после подбора. */
const t = (k: string) => getGameData()!.texts.t(k);
const notebookArt = `${import.meta.env.BASE_URL}assets/img/props/prop_ksyusha_notebook.png`;
const phase = ref<'off' | 'show' | 'fly'>('off');
const timers: ReturnType<typeof setTimeout>[] = [];
const book = ref<HTMLImageElement | null>(null);
/** Куда лететь: к кнопке Блокнота, где бы HUD ни стоял (сверху справа или столбиком в поле телефона). */
const flight = ref('translate(780px, -440px) scale(.25)');

function aim () {
    const btn = document.querySelector('[data-test=notebook-btn]')?.getBoundingClientRect();
    const img = book.value?.getBoundingClientRect();
    if (!btn || !img || !btn.width) return;
    const k = stageRect.scale || 1;
    const dx = (btn.left + btn.width / 2 - (img.left + img.width / 2)) / k;
    const dy = (btn.top + btn.height / 2 - (img.top + img.height / 2)) / k;
    flight.value = `translate(${Math.round(dx)}px, ${Math.round(dy)}px) scale(.25)`;
}

const off = bus.on('notebook:arrive', () => {
    phase.value = 'show';
    timers.push(setTimeout(() => { aim(); phase.value = 'fly'; }, 1400));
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
        <img ref="book" class="book" :class="phase" :style="phase === 'fly' ? { transform: flight } : undefined" :src="notebookArt" alt="" />
        <p v-if="phase === 'show'" class="cap">{{ t('ui.notebook.arrive') }}</p>
    </div>
</template>

<style scoped>
.arrive-layer { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
.book { width: 300px; transition: transform .6s ease-in, opacity .6s ease-in; }
.book.fly { opacity: .2; }
.cap { margin: 22px 0 0; border: 1px solid var(--ui-brass); font-size: 42px; color: var(--ui-cream); background: var(--ui-panel-fill); padding: 12px 28px; border-radius: 12px; }
@media (prefers-reduced-motion: reduce) { .book { transition: none; } }
</style>
