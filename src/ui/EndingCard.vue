<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { getAudio } from '../game/audio/AudioManager';
import { getGameData } from '../game/data/gameData';
import { CARD_CPS, charsVisibleCps } from './typewriter';

const emit = defineEmits<{ next: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
const text = t('l08.card.text');
const postcard = `${import.meta.env.BASE_URL}assets/img/ui/finale_postcard.webp`;
const flashDuration = 210;
const start = performance.now();
const now = ref(start);
let raf = requestAnimationFrame(function tick () { now.value = performance.now(); raf = requestAnimationFrame(tick); });
onMounted(() => getAudio()?.playSfx('sfx_camera_shutter'));
onUnmounted(() => cancelAnimationFrame(raf));
const skip = ref(false);
const captured = computed(() => now.value - start >= flashDuration);
const shown = computed(() => (skip.value ? text : text.slice(0, charsVisibleCps(now.value - start - flashDuration, CARD_CPS, text.length))));
const done = computed(() => shown.value.length >= text.length);
</script>

<template>
    <div class="ui-scrim" :class="{ capturing: !captured }" data-test="ending-card" @click="captured && (skip = true)">
        <div v-if="!captured" class="camera-flash" data-test="camera-flash" :style="{ animationDuration: `${flashDuration}ms` }" aria-hidden="true"></div>
        <div v-show="captured" class="card">
            <img class="postcard" :src="postcard" :alt="t('l08.card.photo')" width="1672" height="941" />
            <div class="caption">
                <div class="text">{{ shown }}</div>
                <button v-if="done" type="button" class="next brass-button" data-test="ending-next" @click.stop="emit('next')">{{ t('ui.next') }}</button>
            </div>
        </div>
    </div>
</template>

<style scoped>
.capturing { background: transparent; }
.camera-flash { position: absolute; inset: 0; background: #fff5e3; animation: shutter-flash ease-out both; }
@keyframes shutter-flash { from { opacity: .85; } to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .camera-flash { display: none; } }
.card { display: grid; width: min(1360px, 88%); gap: var(--ui-space-24); color: var(--ui-cream); }
.postcard { display: block; width: 100%; height: auto; border-radius: 22px; box-shadow: 0 16px 48px #100c19c9; }
.caption { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: var(--ui-space-32); min-height: 144px; }
.text { align-self: start; font: 500 35px/1.35 var(--ui-font); white-space: pre-wrap; }
.next { font-size: 31px; padding-inline: var(--ui-space-32); }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .card { width: min(2100px, 100%); height: 100%; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; }
    .postcard { max-height: 100%; object-fit: contain; }
    .caption { align-self: stretch; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; align-items: stretch; min-height: 0; padding: 16px; }
    .text { align-self: stretch; overflow-y: auto; font-size: var(--mobile-text); }
}
</style>
