<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { getAudio } from '../game/audio/AudioManager';
import { getGameData } from '../game/data/gameData';

const emit = defineEmits<{ done: [] }>();
const { texts } = getGameData()!;
const audio = getAudio();
const ticketRevealAt = 5400;

/**
 * Звуки отправления по времени CSS-анимации (мс от начала сцены): часы сменяются на 00:00 в 1650,
 * поезд трогается в 2850, билет — в 5400. Сборка звуков — tools/audio/build_express_departure.py.
 */
const DEPARTURE_CUES: ReadonlyArray<{ at: number; key: string; gain: number; pan?: number }> = [
    { at: 250, key: 'sfx_conductor_whistle', gain: 0.55, pan: 0.3 },
    { at: 1150, key: 'sfx_train_door', gain: 0.6, pan: 0.3 },
    { at: 1650, key: 'sfx_train_horn', gain: 0.85, pan: -0.25 },
    { at: 2450, key: 'sfx_steam_hiss', gain: 0.45, pan: -0.15 },
    { at: 2800, key: 'sfx_couplings', gain: 0.7, pan: 0.15 },
    { at: 2900, key: 'sfx_chuff_accel', gain: 0.9, pan: -0.2 },
    { at: 3900, key: 'sfx_rails_clack', gain: 0.6, pan: -0.3 },
    { at: 5000, key: 'sfx_wind_platform', gain: 0.5 },
];
/** Сигнал, опоздавший сильнее (вкладка была неактивна), пропускаем: он уже не совпадёт с картинкой. */
const MAX_CUE_LATENESS = 400;
const timers: number[] = [];

onMounted(() => {
    const startedAt = performance.now();
    audio?.setMuted(true);
    for (const cue of DEPARTURE_CUES) {
        timers.push(window.setTimeout(() => {
            if (document.hidden || performance.now() - startedAt - cue.at > MAX_CUE_LATENESS) return;
            audio?.playSfx(cue.key, cue.gain, cue.pan ?? 0);
        }, cue.at));
    }
});
onUnmounted(() => {
    timers.forEach(t => window.clearTimeout(t));
    audio?.setMuted(false);
});
</script>

<template>
    <div class="post-credits full-bleed" data-test="post-credits" :style="{ '--ticket-delay': `${ticketRevealAt}ms` }" @animationend.self="emit('done')">
        <div class="platform" aria-hidden="true">
            <div class="station-clock">
                <span>23:59</span>
                <span>00:00</span>
            </div>
        </div>
        <div class="departure" aria-hidden="true">
            <div class="carriages">
                <div class="carriage-art">
                    <div class="carriage-window">
                        <div class="window-shadow"></div>
                    </div>
                </div>
            </div>
            <div class="steam"></div>
        </div>
        <div class="ticket-shot">
            <div class="return-ticket" data-test="return-ticket">
                <div class="railway">{{ texts.t('postcredits.train') }}</div>
                <div class="passenger">{{ texts.t('postcredits.passenger') }}</div>
                <div class="ticket-type">{{ texts.t('postcredits.return') }}</div>
            </div>
            <button type="button" class="brass-button secondary" @click="emit('done')">{{ texts.t('ui.next') }}</button>
        </div>
    </div>
</template>

<style scoped>
.post-credits {
    --station: url('/assets/img/backgrounds/bg_station_t23.webp');
    --run-time: 12s;
    position: absolute;
    inset: 0;
    overflow: hidden;
    isolation: isolate;
    background: #070a13;
    pointer-events: auto;
    animation: fade-out var(--run-time) linear both;
}
.platform, .departure, .ticket-shot, .carriages, .steam { position: absolute; inset: 0; }
.platform {
    background: linear-gradient(0deg, #070a1377, transparent 56%, #070a1355), var(--station) center / cover no-repeat;
    animation: platform-shot 3.4s linear both;
}
.station-clock {
    position: absolute;
    top: 17%;
    left: 50%;
    display: grid;
    transform: translateX(-50%);
    padding: 8px 26px;
    border: 2px solid #856540;
    background: #1c1517;
    box-shadow: 0 6px 24px #070a13aa, inset 0 0 0 4px #392921;
    color: #f0c77e;
    font: 600 50px/1.2 var(--ui-font);
    font-variant-numeric: tabular-nums;
    letter-spacing: .12em;
}
.station-clock span { grid-area: 1 / 1; }
.station-clock span:first-child { animation: clock-old 1.65s step-end both; }
.station-clock span:last-child { animation: clock-new 1.65s step-end both; }
.departure { overflow: hidden; animation: departure-shot 3.1s 2.85s linear both; }
.carriages {
    inset: 0 -75% 0 -25%;
    animation: depart 3.1s 2.85s ease-in both;
}
.carriage-art {
    position: absolute;
    left: 81%;
    top: 51%;
    width: 155%;
    aspect-ratio: 2880 / 1080;
    transform: translate(-81%, -51%);
    background: var(--station) center / 100% 100% no-repeat;
}
.carriage-window {
    /* Стекло третьего окна в исходном рисунке 2880×1080. Маска сохраняет переплёт рамы. */
    position: absolute;
    left: calc(1771 / 2880 * 100%);
    top: calc(470 / 1080 * 100%);
    width: calc(57 / 2880 * 100%);
    height: calc(67 / 1080 * 100%);
    overflow: hidden;
    border-radius: 17% 17% 0 0 / 16% 16% 0 0;
    mask:
        linear-gradient(#000 0 0) 0 0 / 46% 42% no-repeat,
        linear-gradient(#000 0 0) 100% 0 / 43% 42% no-repeat,
        linear-gradient(#000 0 0) 0 100% / 100% 52% no-repeat;
}
.window-shadow {
    position: absolute;
    inset: 5% -27% -54% 5%;
    background: url('/assets/img/characters/m_shadow.png') center top / contain no-repeat;
    filter: brightness(0) blur(1px);
    animation: glimpse 1.65s 3.2s ease-in-out both;
}
.steam {
    background: radial-gradient(ellipse at 42% 70%, #b8c2d5a8, transparent 54%);
    mix-blend-mode: screen;
    animation: steam 3.1s 2.85s ease-out both;
}
.ticket-shot {
    display: grid;
    place-items: center;
    background: radial-gradient(ellipse at 50% 50%, #423128 0%, #171521 43%, #070a13 77%);
    animation: ticket-shot 850ms var(--ticket-delay) ease-out both;
}
.return-ticket {
    position: relative;
    width: min(660px, 72%);
    box-sizing: border-box;
    padding: 48px 56px;
    border: 8px double #936849;
    border-radius: 12px;
    background: radial-gradient(ellipse at 40% 40%, #f8e6bf, #d2a873);
    color: #482e28;
    box-shadow: 0 22px 65px #05060bc9;
    text-align: center;
    animation: turnover 850ms var(--ticket-delay) ease-out both;
}
.return-ticket::after {
    content: '';
    position: absolute;
    right: 30px;
    bottom: 30px;
    width: 23px;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #201921;
    box-shadow: inset 1px 3px 4px #08080b, 0 1px #fff3bd;
}
.railway { padding-bottom: 20px; border-bottom: 1px solid #987250; font-size: 32px; letter-spacing: .14em; text-transform: uppercase; }
.passenger { padding: 18px 0 10px; font-size: 84px; line-height: 1.05; font-variation-settings: var(--ui-display-style); }
.ticket-type { color: #782f35; font-size: 35px; letter-spacing: .16em; text-transform: uppercase; }
button { position: absolute; right: 44px; bottom: 34px; font-size: 29px; }

@keyframes clock-old { to { opacity: 0; } }
@keyframes clock-new { from { opacity: 0; } to { opacity: 1; } }
@keyframes platform-shot { 0%, 96% { opacity: 1; } 100% { opacity: 0; } }
@keyframes departure-shot { 0%, 100% { opacity: 0; } 9%, 84% { opacity: 1; } }
@keyframes depart { from { transform: translateX(3%); } to { transform: translateX(-29%); } }
@keyframes glimpse { 0%, 100% { opacity: 0; } 32%, 56% { opacity: .85; } }
@keyframes steam { from { opacity: 0; transform: translateX(35%); } to { opacity: .85; transform: translateX(-23%); } }
@keyframes ticket-shot { from { opacity: 0; visibility: hidden; } to { opacity: 1; visibility: visible; } }
@keyframes turnover { from { transform: perspective(1200px) rotateY(-100deg) rotate(-8deg) scale(.8); } to { transform: rotate(-2deg); } }
@keyframes fade-out { 0%, 94% { opacity: 1; } 100% { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
    .carriages, .steam, .return-ticket { animation: none; }
}
</style>
