<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { gameState } from '../state/gameState';
import { noteText } from '../game/notebook/noteText';
import type { NoteId } from '../game/data/types';

/** Записка «М.»: листок падает сверху (~1 с), затем текст и подпись; клик закрывает. */
const t = (k: string) => getGameData()!.texts.t(k);
const noteId = ref<NoteId | null>(null);
const landed = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

const offShow = bus.on('note:show', ({ noteId: id }) => {
    noteId.value = id;
    landed.value = false;
    clearTimeout(timer);
    timer = setTimeout(() => { landed.value = true; }, 1000);
});
function close () {
    if (!noteId.value || !landed.value) return;
    noteId.value = null;
    bus.emit('note:closed');
}
onUnmounted(() => { offShow(); clearTimeout(timer); });
</script>

<template>
    <div v-if="noteId" class="note-layer full-bleed" data-test="note" @click="close">
        <div class="paper" :class="{ landed }">
            <template v-if="landed">
                <p class="text" data-test="note-text">{{ noteText(noteId, gameState, t) }}</p>
                <p class="sign">— М.</p>
            </template>
        </div>
    </div>
</template>

<style scoped>
.note-layer { position: absolute; inset: 0; display: grid; place-items: center; background: var(--ui-shade); pointer-events: auto; cursor: var(--cursor-action); }
.paper { width: 780px; min-height: 320px; box-sizing: border-box; padding: 48px 64px; background: url('/assets/img/ui/ui_note.png') center / contain no-repeat; filter: drop-shadow(0 9px 16px #21101d80); color: var(--ui-ink); transform: translateY(-900px) rotate(-12deg); animation: fall 1s ease-out forwards; }
.paper.landed { background: var(--ui-page-fill); border: 3px solid var(--ui-brass); border-radius: 8px; box-shadow: inset 0 0 0 7px #f4dfb6; transform: rotate(-2deg); animation: none; }
.text { font: 500 42px/1.35 var(--ui-font); font-variation-settings: 'INFM' 45; margin: 0 0 32px; white-space: pre-wrap; }
.sign { font: 600 38px var(--ui-font); color: var(--ui-wine-ink); text-align: right; margin: 0; }
@media (prefers-reduced-motion: reduce) { .paper { animation: none; transform: rotate(-2deg); } }
@keyframes fall { 0% { transform: translateY(-900px) rotate(-12deg); } 60% { transform: translateY(20px) rotate(4deg); } 100% { transform: rotate(-2deg); } }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .paper { width: min(1300px, 90%); padding: 32px 48px; max-height: 88%; overflow-y: auto; }
    .paper.landed { transform: none; }
    .text, .sign { font-size: var(--mobile-text); }
}
</style>
