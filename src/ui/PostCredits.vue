<script setup lang="ts">
import { videoSrc } from '../game/assets/preload';
import { onMounted, onUnmounted, ref } from 'vue';
import { getAudio } from '../game/audio/AudioManager';
import { getGameData } from '../game/data/gameData';
import { uiState } from './uiState';

/**
 * Сцена после титров: ролик «Отправление экспресса» (tools/cutscenes/render_departure.py → express_departure.mp4,
 * звук в самом ролике), затем крупный план обратного билета — имя Ксюши пишет игра поверх картинки билета.
 * Не запустился ролик со звуком (браузер не дал) — пробуем без звука; не грузится вовсе — сразу билет.
 */
const emit = defineEmits<{ done: [] }>();
const { texts } = getGameData()!;
const audio = getAudio();
const base = import.meta.env.BASE_URL;
/** Сколько билет держится на экране до возврата в меню (кнопка «Дальше» — раньше). */
const TICKET_HOLD_MS = 6000;

const video = ref<HTMLVideoElement | null>(null);
const phase = ref<'film' | 'ticket'>('film');
let holdTimer = 0;
let startTimer = 0;

function showTicket () {
    if (phase.value === 'ticket') return;
    phase.value = 'ticket';
    holdTimer = window.setTimeout(() => emit('done'), TICKET_HOLD_MS);
}

async function play () {
    audio?.finishFilmFade();
    const v = video.value;
    if (!v) return showTicket();
    const s = uiState.settings;
    v.volume = Math.min(1, Math.max(0, Math.max(s.musicVolume, s.sfxVolume) / 100));
    try {
        await v.play();
    } catch (e) {
        if ((e as DOMException).name !== 'NotAllowedError') return showTicket();
        v.muted = true;
        try { await v.play(); } catch { showTicket(); }
    }
}

onMounted(() => {
    audio?.setMuted(true);
    startTimer = window.setTimeout(() => void play(), audio?.untilSilent() ?? 0);   // сначала стихнет музыка титров
});
onUnmounted(() => {
    window.clearTimeout(startTimer);
    window.clearTimeout(holdTimer);
    audio?.setMuted(false);
});
</script>

<template>
    <div class="post-credits full-bleed" data-test="post-credits">
        <video
            v-if="phase === 'film'" ref="video" class="film" :src="videoSrc('express_departure')"
            playsinline preload="auto" @ended="showTicket" @error="showTicket"
        />
        <div v-else class="ticket-shot">
            <div class="return-ticket" data-test="return-ticket" :style="{ backgroundImage: `url(${base}assets/img/ui/ui_return_ticket.webp)` }">
                <div class="railway">{{ texts.t('postcredits.train') }}</div>
                <div class="ticket-type">{{ texts.t('postcredits.return') }}</div>
                <div class="passenger">{{ texts.t('postcredits.passenger') }}</div>
            </div>
            <button type="button" class="brass-button secondary" @click="emit('done')">{{ texts.t('ui.next') }}</button>
        </div>
    </div>
</template>

<style scoped>
.post-credits {
    position: absolute;
    inset: 0;
    overflow: hidden;
    background: #070a13;
    pointer-events: auto;
}
.film { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background: #070a13; }
.ticket-shot {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    /* Ролик кончается наездом на билет на перроне: тот же тёплый свет фонаря */
    background: radial-gradient(ellipse at 50% 50%, #423128 0%, #171521 43%, #070a13 77%);
    animation: ticket-shot 700ms ease-out both, fade-out var(--hold, 6000ms) linear both;
}
/* Картинка билета 1200×640: три пустых поля — узкое над линией y 269, узкое над линией 310, крупное над 468 */
.return-ticket {
    position: relative;
    width: 1100px;
    aspect-ratio: 1200 / 640;
    background: center / 100% 100% no-repeat;
    color: #482e28;
    text-align: center;
    filter: drop-shadow(0 22px 40px #05060bc9);
    animation: turnover 850ms ease-out both;
}
.return-ticket > div { position: absolute; left: 0; right: 0; transform: translateY(-50%); white-space: nowrap; }
.railway { top: calc(248 / 640 * 100%); left: calc(305 / 1200 * 100%); right: calc(315 / 1200 * 100%); font-size: 26px; letter-spacing: .14em; text-transform: uppercase; }
.ticket-type { top: calc(291 / 640 * 100%); left: calc(122 / 1200 * 100%); right: calc(120 / 1200 * 100%); color: #782f35; font-size: 25px; letter-spacing: .16em; text-transform: uppercase; }
.passenger { top: calc(400 / 640 * 100%); left: calc(130 / 1200 * 100%); right: calc(240 / 1200 * 100%); font-size: 104px; line-height: 1; font-variation-settings: var(--ui-display-style); }
button { position: absolute; right: 44px; bottom: max(34px, var(--home, 0px)); font-size: 29px; }

@keyframes ticket-shot { from { opacity: 0; } to { opacity: 1; } }
@keyframes turnover { from { transform: perspective(1200px) rotateX(55deg) rotate(-8deg) scale(.7); } to { transform: rotate(-2deg); } }
@keyframes fade-out { 0%, 92% { filter: none; } 100% { filter: brightness(0); } }

@media (prefers-reduced-motion: reduce) {
    .return-ticket { animation: none; }
}
</style>
