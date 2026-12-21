<script setup lang="ts">
import { videoSrc } from '../game/assets/preload';
import { nextTick, onUnmounted, ref, watch } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { uiState } from './uiState';

/**
 * Ролик-катсцена поверх сцены (`video:play` → `video:done`). Пропуск — только кнопкой, чтобы случайный клик
 * не оборвал вступление. Если браузер не дал запустить звук без клика — большая кнопка «▶».
 * Ошибка загрузки не держит игру: ролик сразу считается досмотренным.
 */
const t = (k: string) => getGameData()?.texts.t(k) ?? 'Пропустить';
const videoId = ref<string | null>(null);
const video = ref<HTMLVideoElement | null>(null);
const needsTap = ref(false);

function volume (): number {
    const s = uiState.settings;
    return Math.min(1, Math.max(0, Math.max(s.musicVolume, s.sfxVolume) / 100));
}

async function start () {
    const v = video.value;
    if (!v) return;
    v.volume = volume();
    try {
        await v.play();
        needsTap.value = false;
    } catch (e) {
        if (!videoId.value) return;   // ролик уже закрыли
        if ((e as DOMException).name === 'NotAllowedError') needsTap.value = true;
        else if ((e as DOMException).name !== 'AbortError') fail(e);
    }
}

function finish () {
    if (!videoId.value) return;
    videoId.value = null;
    needsTap.value = false;
    bus.emit('video:done');
}

function fail (e: unknown) {
    console.warn('[VideoOverlay] ролик не воспроизводится, пропускаю', e);
    finish();
}

const offPlay = bus.on('video:play', async ({ id }) => {
    videoId.value = id;
    needsTap.value = false;
    await nextTick();
    void start();
});
const offStop = bus.on('video:stop', () => { videoId.value = null; needsTap.value = false; });

watch(() => uiState.paused, paused => {
    const v = video.value;
    if (!v || !videoId.value) return;
    if (paused) v.pause();
    else if (!needsTap.value) void start();
});
watch(() => [uiState.settings.musicVolume, uiState.settings.sfxVolume], () => {
    if (video.value) video.value.volume = volume();
});

onUnmounted(() => {
    offPlay();
    offStop();
    finish();   // ушли в меню посреди ролика: игра не ждёт, звук возвращается
});
</script>

<template>
    <div v-if="videoId" class="video-layer full-bleed" data-test="video">
        <video
            ref="video" class="film" :src="videoSrc(videoId)" playsinline preload="auto"
            @ended="finish" @error="fail(video?.error)"
        />
        <button v-if="needsTap" class="tap" data-test="video-play" :aria-label="'▶'" @click="start">▶</button>
        <button class="btn brass-button skip" data-test="video-skip" @click="finish">{{ t('ui.skip') }} ▶▶</button>
    </div>
</template>

<style scoped>
.video-layer { position: absolute; inset: 0; background: #000; pointer-events: auto; }
.film { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background: #000; }
.tap { position: absolute; left: 50%; top: 50%; width: 220px; height: 220px; transform: translate(-50%, -50%); border-radius: 50%; border: 6px solid var(--ui-brass); background: #000a; color: var(--ui-cream); font-size: 96px; cursor: var(--cursor-action); }
.skip { position: absolute; right: 32px; bottom: 32px; font-size: 30px; opacity: 0.55; transition: opacity 0.2s; }
.skip:hover, .skip:focus-visible { opacity: 1; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .skip { opacity: 1; right: var(--ui-edge); bottom: var(--ui-edge); }
}
</style>
