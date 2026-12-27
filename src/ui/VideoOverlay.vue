<script setup lang="ts">
import { videoSrc, vReleaseVideo } from '../game/assets/preload';
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { uiState } from './uiState';

/**
 * Ролик-катсцена поверх сцены (`video:play` → `video:done`). Пропуск — только кнопкой, чтобы случайный клик
 * не оборвал вступление. Если браузер не дал запустить звук без клика — большая кнопка «▶».
 * Ошибка загрузки не держит игру: ролик сразу считается досмотренным.
 */
defineProps<{ covered?: boolean }>();
const t = (k: string) => getGameData()?.texts.t(k) ?? 'Пропустить';
const videoId = ref<string | null>(null);
const video = ref<HTMLVideoElement | null>(null);
const needsTap = ref(false);
/** Страница скрыта (свернули Safari, заблокировали экран). */
const hidden = ref(document.hidden);
const held = computed(() => uiState.paused || uiState.portrait || hidden.value);

function volume (): number {
    const s = uiState.settings;
    return Math.min(1, Math.max(0, Math.max(s.musicVolume, s.sfxVolume) / 100));
}

async function start () {
    const v = video.value;
    if (!v || held.value) return;   // запустится, когда экран снова будет виден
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

/** Ролик остановила система (звонок, Siri), а не игра: без кнопки «▶» он бы так и стоял. */
function onPause () {
    const v = video.value;
    if (v?.paused && !v.ended && !held.value) needsTap.value = true;
}

const onVisibility = () => { hidden.value = document.hidden; };
document.addEventListener('visibilitychange', onVisibility);

watch(held, on => {
    const v = video.value;
    if (!v || !videoId.value) return;
    if (on) v.pause();
    else void start();   // если Safari не даст — появится «▶»
});
watch(() => [uiState.settings.musicVolume, uiState.settings.sfxVolume], () => {
    if (video.value) video.value.volume = volume();
});

onUnmounted(() => {
    document.removeEventListener('visibilitychange', onVisibility);
    offPlay();
    offStop();
    finish();   // ушли в меню посреди ролика: игра не ждёт, звук возвращается
});
</script>

<template>
    <div v-if="covered && !videoId" class="video-layer full-bleed" aria-hidden="true" />
    <div v-if="videoId" class="video-layer full-bleed" data-test="video">
        <video v-release-video
            ref="video" class="film" :src="videoSrc(videoId)" playsinline preload="auto"
            @ended="finish" @pause="onPause" @playing="needsTap = false" @error="fail(video?.error)"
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
    .skip { opacity: 1; right: var(--ui-edge); bottom: var(--ui-bottom); }
}
</style>
