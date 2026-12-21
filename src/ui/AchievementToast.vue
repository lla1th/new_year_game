<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { bus } from '../events';
import { getAudio } from '../game/audio/AudioManager';
import { getGameData } from '../game/data/gameData';
import { album, COMICS_KEY, comicsOpen } from '../game/achievements/album';
import { gameState } from '../state/gameState';
import { stageRect } from './stage';
import { blocksAchievementToast, uiState } from './uiState';

/** Плашка «Ачивка!» сверху экрана. Не перекрывает реплики и другие игровые окна. */
const props = defineProps<{ hold: boolean }>();
const t = (k: string) => getGameData()!.texts.t(k);
const SHOW_MS = 3800;
const current = ref<string | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;
// Пока грузится уровень, тост ждёт сцену: иначе он мелькнёт под экраном загрузки.
const loading = ref(true);
const noteShown = ref(false);
const offLoading = bus.on('loading', ({ progress }) => { if (progress !== null) loading.value = true; });
const offReady = bus.on('scene:ready', () => { loading.value = false; });
const offNote = bus.on('note:show', () => { noteShown.value = true; });
const offNoteClosed = bus.on('note:closed', () => { noteShown.value = false; });
const blocked = computed(() => props.hold || loading.value || noteShown.value || blocksAchievementToast(uiState));

function stopTimer () {
    clearTimeout(timer);
    timer = undefined;
}

function showForFullDuration () {
    timer = setTimeout(() => { timer = undefined; current.value = null; next(); }, SHOW_MS);
}

function next () {
    if (current.value || blocked.value || !album.toasts.length) return;
    const [id, ...rest] = album.toasts;
    album.toasts = rest;
    current.value = id;
    getAudio()?.playSfx('sfx_hihik');
    // Альбом живёт в Блокноте: точка «новое» на его кнопке, если Блокнот уже есть.
    if (gameState.hasFlag('HOME_NOTEBOOK_GOT') && !uiState.notebookOpen) uiState.notebookNew = true;
    showForFullDuration();
}

watch(() => [album.toasts.length, blocked.value], () => {
    if (blocked.value) {
        // Even a notification already on screen disappears immediately. Keep its id so it can
        // return without replaying the reward sound and without losing any queued achievements.
        stopTimer();
    } else if (current.value) {
        if (timer === undefined) showForFullDuration();
    } else next();
}, { immediate: true });
onUnmounted(() => { stopTimer(); offLoading(); offReady(); offNote(); offNoteClosed(); });
</script>

<template>
    <div v-show="!blocked" class="toast-layer">
        <Transition name="drop">
            <div v-if="current" class="toast" :class="{ side: !stageRect.rails }" role="status" data-test="achievement-toast">
                <span class="badge" aria-hidden="true">★</span>
                <span class="text">
                    <small>{{ t('album.toast') }}</small>
                    <b>{{ t(`ach.${current}.title`) }}</b>
                    <!-- Комиксы — спойлеры: до прохождения игры тост не называет комикс. -->
                    <small v-if="current === COMICS_KEY">{{ t('album.toastAllComics') }}</small>
                    <small v-else-if="comicsOpen()">{{ t('album.toastComic') }} «{{ t(`comic.${current}.title`) }}»</small>
                </span>
            </div>
        </Transition>
    </div>
</template>

<style scoped>
.toast-layer { position: absolute; inset: 0; pointer-events: none; z-index: 5; }
.toast { position: absolute; top: 28px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 22px; padding: 14px 34px 14px 18px; max-width: calc(100% - 2 * var(--ui-edge)); box-sizing: border-box; color: var(--ui-cream); background: var(--ui-panel-fill); border: 3px solid var(--ui-brass); border-radius: 16px; box-shadow: 0 12px 30px #1c1020a0; pointer-events: none; }
.badge { display: flex; align-items: center; justify-content: center; width: 78px; height: 78px; border-radius: 50%; font-size: 50px; color: var(--ui-wine); background: radial-gradient(circle at 35% 30%, #fff1c4, var(--ui-gold) 60%, var(--ui-brass)); }
.text { display: flex; flex-direction: column; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
.text small { font-size: 24px; color: var(--ui-muted); }
.text b { font-size: 38px; color: var(--ui-gold); }
.drop-enter-active, .drop-leave-active { transition: transform .35s ease, opacity .35s ease; }
.drop-enter-from, .drop-leave-to { transform: translate(-50%, -140%); opacity: 0; }
@media (prefers-reduced-motion: reduce) { .drop-enter-active, .drop-leave-active { transition: none; } }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .toast { max-width: calc(100% - 2 * var(--ui-edge)); box-sizing: border-box; padding: 12px 20px; gap: 12px; }
    .badge { flex-shrink: 0; }
    /* Without side rails the HUD buttons take the top right corner: keep the toast clear of them. */
    .toast.side { left: var(--ui-edge); top: var(--ui-edge); transform: none; max-width: calc(100% - 5 * var(--min-touch) - 140px); }
    .toast.side:is(.drop-enter-from, .drop-leave-to) { transform: translateY(-140%); }
    .text small { font-size: var(--mobile-small); }
    .text b { font-size: var(--mobile-text); }
}
</style>
