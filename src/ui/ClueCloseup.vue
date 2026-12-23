<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue';
import { bus } from '../events';
import { clueCloseup } from './clueCloseup';
import { uiState } from './uiState';

/**
 * Находка крупно: картинка во весь экран, поверх идут слова Ксюши (DialogBox). Уходит вместе с репликой.
 * Ничего не ждёт и не перехватывает нажатий — сценарий идёт как обычно.
 */
const NO_DIALOG_MS = 2500;
const src = ref<string | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;

const off = bus.on('clue:new', ({ clueId }) => {
    clearTimeout(timer);
    src.value = clueCloseup(clueId);
    if (src.value) timer = setTimeout(() => { if (!uiState.dialogActive) src.value = null; }, NO_DIALOG_MS);
});
watch(() => uiState.dialogActive, on => { if (!on) src.value = null; });
watch(src, v => { uiState.clueCloseup = !!v; }, { flush: 'sync' });
onUnmounted(() => { off(); clearTimeout(timer); uiState.clueCloseup = false; });
</script>

<template>
    <Transition name="closeup">
        <div v-if="src" class="closeup-layer full-bleed" data-test="clue-closeup"><img :src="src" alt="" /></div>
    </Transition>
</template>

<style scoped>
.closeup-layer { position: absolute; background: #160a12; overflow: hidden; pointer-events: none; }
img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 35%; animation: near 6s ease-out both; }
.closeup-enter-active, .closeup-leave-active { transition: opacity .35s; }
.closeup-enter-from, .closeup-leave-to { opacity: 0; }
@keyframes near { from { transform: scale(1); } to { transform: scale(1.05); } }
@media (prefers-reduced-motion: reduce) { img { animation: none; } }
</style>
