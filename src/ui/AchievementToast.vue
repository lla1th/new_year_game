<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue';
import { bus } from '../events';
import { getAudio } from '../game/audio/AudioManager';
import { getGameData } from '../game/data/gameData';
import { album, COMICS_KEY, comicsOpen } from '../game/achievements/album';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';

/** Плашка «Ачивка!» сверху экрана. Ждёт, пока не идёт ролик или финал (`hold`). */
const props = defineProps<{ hold: boolean }>();
const t = (k: string) => getGameData()!.texts.t(k);
const SHOW_MS = 3800;
const current = ref<string | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;
// Пока грузится уровень, тост ждёт сцену: иначе он мелькнёт под экраном загрузки.
const loading = ref(true);
const offLoading = bus.on('loading', ({ progress }) => { if (progress !== null) loading.value = true; });
const offReady = bus.on('scene:ready', () => { loading.value = false; });

function next () {
    if (current.value || props.hold || loading.value || !album.toasts.length) return;
    const [id, ...rest] = album.toasts;
    album.toasts = rest;
    current.value = id;
    getAudio()?.playSfx('sfx_hihik');
    // Альбом живёт в Блокноте: точка «новое» на его кнопке, если Блокнот уже есть.
    if (gameState.hasFlag('HOME_NOTEBOOK_GOT') && !uiState.notebookOpen) uiState.notebookNew = true;
    timer = setTimeout(() => { current.value = null; next(); }, SHOW_MS);
}

watch(() => [album.toasts.length, props.hold, loading.value], next, { immediate: true });
onUnmounted(() => { clearTimeout(timer); offLoading(); offReady(); });
</script>

<template>
    <Transition name="drop">
        <div v-if="current" class="toast" role="status" data-test="achievement-toast">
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
</template>

<style scoped>
.toast { position: absolute; top: 28px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 22px; padding: 14px 34px 14px 18px; color: var(--ui-cream); background: var(--ui-panel-fill); border: 3px solid var(--ui-brass); border-radius: 16px; box-shadow: 0 12px 30px #1c1020a0; pointer-events: none; z-index: 5; }
.badge { display: flex; align-items: center; justify-content: center; width: 78px; height: 78px; border-radius: 50%; font-size: 50px; color: var(--ui-wine); background: radial-gradient(circle at 35% 30%, #fff1c4, var(--ui-gold) 60%, var(--ui-brass)); }
.text { display: flex; flex-direction: column; gap: 2px; }
.text small { font-size: 24px; color: var(--ui-muted); }
.text b { font-size: 38px; color: var(--ui-gold); }
.drop-enter-active, .drop-leave-active { transition: transform .35s ease, opacity .35s ease; }
.drop-enter-from, .drop-leave-to { transform: translate(-50%, -140%); opacity: 0; }
@media (prefers-reduced-motion: reduce) { .drop-enter-active, .drop-leave-active { transition: none; } }
</style>
