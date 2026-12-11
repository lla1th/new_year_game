<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { CARD_CPS, charsVisibleCps } from './typewriter';

/** The ending card: the author's greeting (ru.json l08.card.text) prints slowly, then the gift line. */
const emit = defineEmits<{ next: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
const text = t('l08.card.text');
const gift = t('l08.card.gift');
const start = performance.now();
const now = ref(start);
let raf = requestAnimationFrame(function tick () { now.value = performance.now(); raf = requestAnimationFrame(tick); });
onUnmounted(() => cancelAnimationFrame(raf));
const skip = ref(false);
const shown = computed(() => (skip.value ? text : text.slice(0, charsVisibleCps(now.value - start, CARD_CPS, text.length))));
const done = computed(() => shown.value.length >= text.length);
</script>

<template>
    <div class="ui-scrim" data-test="ending-card" @click="skip = true">
        <div class="card">
            <div class="text">{{ shown }}</div>
            <div v-if="done" class="gift" data-test="ending-gift">{{ gift }}</div>
            <button v-if="done" class="next brass-button" data-test="ending-next" @click.stop="emit('next')">{{ t('ui.next') }}</button>
        </div>
    </div>
</template>

<style scoped>
.card { width: 1160px; min-height: 750px; box-sizing: border-box; padding: 146px 148px 128px; background: url('/assets/img/ui/ui_courier_window.webp') center / 100% 100% no-repeat; filter: drop-shadow(0 10px 24px #100c19ad); display: flex; flex-direction: column; gap: var(--ui-space-32); color: var(--ui-ink); }
.text { font: 500 45px/1.3 var(--ui-font); white-space: pre-wrap; min-height: 240px; }
.gift { font: 650 38px/1.25 var(--ui-font); color: var(--ui-wine-ink); }
.next { align-self: flex-end; margin-top: auto; font-size: 31px; padding-inline: var(--ui-space-32); }
.next:focus-visible { outline-color: var(--ui-wine-ink); }
</style>
