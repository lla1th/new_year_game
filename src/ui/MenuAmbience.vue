<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { stageRect } from './stage';
import { MenuIdleClock, type MenuIdleEvent } from './menuIdle';

const props = defineProps<{ active: boolean }>();
const asset = (path: string) => `${import.meta.env.BASE_URL}assets/img/${path}`;
const background = asset('ui/menu-winter-square.webp');
const crow = asset('characters/street_crow.webp');
const shadow = asset('characters/m_shadow_peek.png');
const snowman = asset('characters/snowman_sweep_sheet.webp');

// Keep every glow and character pinned to the painting, including on ultrawide displays.
const artworkRatio = 1672 / 941;
const sceneStyle = computed(() => {
    const width = Math.max(stageRect.frameWidth, stageRect.frameHeight * artworkRatio);
    return { width: `${width}px`, height: `${width / artworkRatio}px` };
});

const lamps = [
    { x: 13.5, y: 27, size: 10, delay: -1, color: '#ffc34c' }, // tree star
    { x: 4, y: 43.8, size: 9, delay: -4, color: '#ffac50' },
    { x: 5.5, y: 56.9, size: 13, delay: -2, color: '#ffb64f' },
    { x: 22.4, y: 60.2, size: 5, delay: -6, color: '#ffbd5b' },
    { x: 37.2, y: 66.8, size: 5, delay: -3, color: '#ffcb68' },
    { x: 67.3, y: 65.2, size: 5, delay: -4, color: '#ffb64f' },
    { x: 78.5, y: 60.5, size: 10, delay: -7, color: '#ffd36e' },
    { x: 93, y: 55, size: 9, delay: -2, color: '#ffb551' },
    { x: 87, y: 39.7, size: 13, delay: -5, color: '#ffcf7e' }, // clock face
];
const twinkles = [
    { x: 25.8, y: 17.4 }, { x: 17.2, y: 12.1 }, { x: 34.8, y: 6.7 },
    { x: 62.4, y: 4.3 }, { x: 75.6, y: 12.8 }, { x: 82.4, y: 18.6 },
];
const flakes = Array.from({ length: 60 }, (_, i) => {
    const near = i % 4 === 0;
    const duration = near ? 8 + (i % 7) : 14 + (i % 9);
    return {
        left: `${(i * 37.61) % 100}%`,
        size: `${near ? 8 + (i % 5) : 3 + (i % 5)}px`,
        opacity: near ? .54 : .24 + (i % 3) * .1,
        delay: `${-(i * 1.37) % duration}s`,
        duration: `${duration}s`,
        wind: `${70 + (i % 9) * 21}px`,
        near,
    };
});

const bursts = [
    { x: 22, y: 20, delay: '0.5s', color: '#ffe2a1' },
    { x: 78, y: 19, delay: '3s', color: '#f8aeaa' },
    { x: 16, y: 35, delay: '6s', color: '#a5dcff' },
    { x: 80, y: 30, delay: '8.5s', color: '#ffdb91' },
];
const sparks = Array.from({ length: 24 }, (_, i) => {
    const angle = i * Math.PI / 12;
    const radius = 92 + (i % 3) * 25;
    return { x: `${Math.cos(angle) * radius}px`, y: `${Math.sin(angle) * radius}px`, size: `${3 + i % 3}px` };
});

const clock = new MenuIdleClock();
const event = ref<MenuIdleEvent | null>(null);
const running = ref(false);
let timer: number | undefined;
let portraitPhone: MediaQueryList | undefined;

function tick () {
    event.value = clock.eventAt(performance.now());
}

function activity () {
    if (!running.value) return;
    clock.activity(performance.now());
    if (event.value !== null) event.value = null;
}

function stopTimer () {
    if (timer !== undefined) window.clearInterval(timer);
    timer = undefined;
}

function syncActive () {
    stopTimer();
    running.value = props.active && !document.hidden && !portraitPhone?.matches;
    clock.setActive(running.value, performance.now());
    event.value = null;
    if (running.value) timer = window.setInterval(tick, 200);
}

watch(() => props.active, syncActive);

onMounted(() => {
    // Load the small character sprites ahead of their first surprise, not at the reveal.
    for (const src of [crow, shadow, snowman]) new Image().src = src;
    window.addEventListener('pointermove', activity, { passive: true, capture: true });
    window.addEventListener('pointerdown', activity, { passive: true, capture: true });
    window.addEventListener('keydown', activity, true);
    window.addEventListener('wheel', activity, { passive: true, capture: true });
    document.addEventListener('visibilitychange', syncActive);
    // Match RotateOverlay: don't spend the surprises behind the phone rotation screen.
    portraitPhone = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
    portraitPhone.addEventListener('change', syncActive);
    syncActive();
});

onUnmounted(() => {
    stopTimer();
    window.removeEventListener('pointermove', activity, true);
    window.removeEventListener('pointerdown', activity, true);
    window.removeEventListener('keydown', activity, true);
    window.removeEventListener('wheel', activity, true);
    document.removeEventListener('visibilitychange', syncActive);
    portraitPhone?.removeEventListener('change', syncActive);
});
</script>

<template>
    <div class="ambience" :class="{ paused: !running }" aria-hidden="true" data-test="menu-ambience">
        <div class="painting" :style="sceneStyle">
            <img class="background" :src="background" alt="" width="1672" height="941" draggable="false" />
            <div class="vignette" />
            <i v-for="(light, i) in lamps" :key="i" class="lamp"
                :style="{ left: light.x + '%', top: light.y + '%', width: light.size + '%', '--light-color': light.color, animationDelay: light.delay + 's' }" />
            <i v-for="(star, i) in twinkles" :key="'star-' + i" class="twinkle"
                :style="{ left: star.x + '%', top: star.y + '%', animationDelay: -i * .9 + 's', animationDuration: 4 + i % 3 + 's' }" />

            <div v-if="event === 'star'" class="shooting-star" data-test="menu-easter-egg" data-event="star" />
            <div v-else-if="event === 'crow'" class="crow" data-test="menu-easter-egg" data-event="crow">
                <img :src="crow" alt="" draggable="false" />
            </div>
            <img v-else-if="event === 'shadow'" class="shadow" :src="shadow" alt="" draggable="false"
                data-test="menu-easter-egg" data-event="shadow" />
            <div v-else-if="event === 'snowman'" class="snowman" data-test="menu-easter-egg" data-event="snowman">
                <div class="snowman-frames" :style="{ backgroundImage: 'url(' + snowman + ')' }" />
            </div>
            <div v-else-if="event === 'fireworks'" class="fireworks" data-test="menu-easter-egg" data-event="fireworks">
                <div v-for="(burst, i) in bursts" :key="i" class="burst"
                    :style="{ left: burst.x + '%', top: burst.y + '%', '--burst-delay': burst.delay, '--spark-color': burst.color }">
                    <i v-for="(spark, j) in sparks" :key="j" :style="{ '--dx': spark.x, '--dy': spark.y, width: spark.size, height: spark.size }" />
                </div>
            </div>
        </div>
        <div class="snow" :style="{ '--travel': stageRect.frameHeight + 60 + 'px' }">
            <i v-for="(flake, i) in flakes" :key="i" :class="{ near: flake.near }"
                :style="{ left: flake.left, width: flake.size, height: flake.size, '--alpha': flake.opacity, '--wind': flake.wind, animationDelay: flake.delay, animationDuration: flake.duration }" />
        </div>
    </div>
</template>

<style scoped>
.ambience { position: absolute; inset: 0; overflow: hidden; pointer-events: none; user-select: none; }
.painting { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); isolation: isolate; overflow: hidden; }
.background { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
.vignette { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 43%, transparent 42%, #040c2455 100%); }
.lamp {
    position: absolute; aspect-ratio: 1; transform: translate(-50%, -50%);
    background: radial-gradient(circle, var(--light-color) 0%, transparent 68%);
    mix-blend-mode: screen; opacity: .14; animation: lamp-glow 7s ease-in-out infinite;
}
@keyframes lamp-glow { 0%, 100% { opacity: .11; } 45% { opacity: .34; } 64% { opacity: .22; } }
.twinkle {
    position: absolute; width: 5px; height: 5px; border-radius: 50%; background: #e7f2ff;
    box-shadow: 0 0 9px 3px #8fbbff90; opacity: .18; animation: twinkle ease-in-out infinite;
}
@keyframes twinkle { 0%, 100% { opacity: .12; transform: scale(.65); } 50% { opacity: .85; transform: scale(1.3); } }
.snow { position: absolute; inset: 0; overflow: hidden; }
.snow i {
    position: absolute; top: -25px; border-radius: 50%; background: #fff3dc;
    opacity: var(--alpha); animation: snowfall linear infinite;
}
.snow i.near { background: #e8f4ff; filter: blur(1.5px); }
@keyframes snowfall { to { transform: translate3d(var(--wind), var(--travel), 0); } }

.shooting-star {
    position: absolute; left: 17%; top: 19%; width: 118px; height: 4px; border-radius: 100%;
    background: linear-gradient(90deg, transparent, #9fbaff, #fff8cc);
    box-shadow: 0 0 10px #dceaff80; opacity: 0; animation: shoot 4s ease-out both;
}
.shooting-star::after {
    content: ''; position: absolute; right: 0; top: -3px; width: 10px; height: 10px;
    border-radius: 50%; background: #fffbee; box-shadow: 0 0 17px 5px #fff3b8;
}
@keyframes shoot {
    0% { opacity: 0; transform: translate(-90%, -80%) rotate(18deg) scaleX(.3); }
    12% { opacity: 1; }
    50% { opacity: 0; transform: translate(280%, 2000%) rotate(18deg) scaleX(1.15); }
    100% { opacity: 0; }
}
.crow { position: absolute; top: 21%; left: 0; width: 8%; animation: fly-by 8s linear both; }
.crow img { display: block; width: 100%; animation: crow-bob 1.15s ease-in-out infinite; }
@keyframes fly-by {
    0% { transform: translate(-112%, 50%) rotate(-12deg); }
    24% { transform: translate(210%, -12%) rotate(-4deg); }
    65% { transform: translate(800%, -45%) rotate(4deg); }
    100% { transform: translate(1380%, 10%) rotate(9deg); }
}
@keyframes crow-bob { 0%, 100% { transform: translateY(0) scaleY(.95); } 50% { transform: translateY(-14%) scaleY(1.04); } }
.shadow {
    position: absolute; left: 83.3%; bottom: 30%; width: 4.6%; opacity: 0;
    transform-origin: bottom right; filter: brightness(.8);
    animation: peek 7s ease-in-out both;
}
@keyframes peek {
    0%, 100% { opacity: 0; transform: translateX(40%) rotate(-8deg) scale(.92); }
    19%, 72% { opacity: .92; transform: translateX(0) rotate(0) scale(1); }
    84% { opacity: .4; transform: translateX(25%) rotate(-4deg); }
}
.snowman {
    position: absolute; left: 4%; bottom: 14%; width: 13%; aspect-ratio: 1;
    animation: snowman-visit 13s ease-in-out both;
}
.snowman::before {
    content: ''; position: absolute; left: 23%; bottom: 3%; width: 58%; height: 9%;
    border-radius: 50%; background: #121b38; filter: blur(8px); opacity: .5;
}
.snowman-frames {
    position: absolute; inset: 0; background-repeat: no-repeat; background-size: 400% 200%;
    animation: sweep 1.6s steps(1, end) infinite;
}
@keyframes sweep {
    0%, 100% { background-position: 0 0; }
    12.5% { background-position: 33.333% 0; }
    25% { background-position: 66.667% 0; }
    37.5% { background-position: 100% 0; }
    50% { background-position: 0 100%; }
    62.5% { background-position: 33.333% 100%; }
    75% { background-position: 66.667% 100%; }
    87.5% { background-position: 100% 100%; }
}
@keyframes snowman-visit {
    0% { transform: translateX(-140%); }
    23%, 76% { transform: translateX(25%); }
    100% { transform: translateX(-140%); }
}
.fireworks { position: absolute; inset: 0; }
.burst { position: absolute; width: 1px; height: 1px; }
.burst i {
    position: absolute; border-radius: 50%; background: var(--spark-color);
    box-shadow: 0 0 8px 2px var(--spark-color); opacity: 0;
    animation: burst 2.8s var(--burst-delay) ease-out both;
}
@keyframes burst {
    0% { opacity: 0; transform: scale(.25); }
    12% { opacity: .9; }
    55% { opacity: .8; }
    100% { opacity: 0; transform: translate(var(--dx), calc(var(--dy) + 35px)) scale(.3); }
}
.paused *, .paused *::before, .paused *::after { animation-play-state: paused !important; }
@media (pointer: coarse) {
    .snow i:nth-child(n + 41) { display: none; }
    .snow i.near { filter: none; }
}
@media (prefers-reduced-motion: reduce) {
    .ambience *, .ambience *::before, .ambience *::after { animation: none !important; }
    .snow { display: none; }
    .lamp { opacity: .15; }
    .shooting-star { opacity: .8; transform: rotate(18deg); }
    .crow { left: 19%; }
    .shadow { opacity: .85; }
    .snowman { transform: translateX(25%); }
    .burst i { opacity: .6; transform: translate(var(--dx), var(--dy)); }
}
</style>
