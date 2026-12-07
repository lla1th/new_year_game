<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';

/**
 * Phones are played in landscape only (UI_UX §6): in portrait on a touch device a full-screen "turn your phone"
 * screen covers everything and the game pauses; turning back continues from the same place.
 */
const emit = defineEmits<{ change: [portrait: boolean] }>();
const portrait = ref(false);
let mqPortrait: MediaQueryList | null = null;
let mqTouch: MediaQueryList | null = null;

function check () {
    portrait.value = !!mqPortrait?.matches && !!mqTouch?.matches;
}
onMounted(() => {
    mqPortrait = window.matchMedia('(orientation: portrait)');
    mqTouch = window.matchMedia('(pointer: coarse)');
    mqPortrait.addEventListener('change', check);
    mqTouch.addEventListener('change', check);
    check();
});
onUnmounted(() => {
    mqPortrait?.removeEventListener('change', check);
    mqTouch?.removeEventListener('change', check);
});
watch(portrait, v => emit('change', v));
</script>

<template>
    <div v-if="portrait" class="rotate" data-test="rotate" @pointerdown.stop.prevent @touchstart.stop.prevent>
        <div class="phone" aria-hidden="true" />
        <p>Поверните телефон горизонтально</p>
    </div>
</template>

<style scoped>
.rotate { position: fixed; inset: 0; z-index: 1000; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 32px; background: var(--ui-night-fill); color: var(--ui-cream); font-size: 27px; text-align: center; padding: 24px; }
.rotate p { max-width: 240px; margin: 0; text-wrap: balance; }
.phone { width: 62px; height: 108px; border: 4px solid var(--ui-gold); border-radius: 13px; box-shadow: inset 0 0 0 3px #be89486e; animation: turn 2s ease-in-out infinite; }
@keyframes turn { 0%, 30% { transform: rotate(0deg); } 60%, 100% { transform: rotate(-90deg); } }
@media (prefers-reduced-motion: reduce) { .phone { animation: none; transform: rotate(-90deg); } }
</style>
