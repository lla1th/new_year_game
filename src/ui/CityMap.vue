<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { DISTRICT_ORDER, type LevelId } from '../game/data/types';
import { districtAccess } from '../game/map/cityAccess';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';

const t = (key: string) => getGameData()!.texts.t(key);
const art = `${import.meta.env.BASE_URL}assets/img/city-map/`;
const access = computed(() => districtAccess(gameState));
const reason = ref<string | null>(null);
const closeButton = ref<HTMLButtonElement | null>(null);
let previousFocus: HTMLElement | null = null;

const districts: Record<LevelId, { x: number; y: number; art: string }> = {
    HOME: { x: 205, y: 318, art: 'home' },
    CHAPEL: { x: 680, y: 129, art: 'chapel' },
    SQUARE: { x: 680, y: 350, art: 'square' },
    FAIR: { x: 1130, y: 500, art: 'fair' },
    FACTORY: { x: 350, y: 522, art: 'factory' },
    STATION: { x: 300, y: 128, art: 'station' },
    FOREST: { x: 1020, y: 287, art: 'forest' },
    CAVE: { x: 1140, y: 127, art: 'cave' },
};

const roads = DISTRICT_ORDER.filter(district => district !== 'SQUARE').map(destination => {
    const origin: LevelId = destination === 'CAVE' ? 'FOREST' : 'SQUARE';
    const from = districts[origin];
    const to = districts[destination];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    return {
        origin, destination,
        style: {
            left: `${from.x}px`,
            top: `${from.y}px`,
            width: `${Math.hypot(dx, dy)}px`,
            transform: `rotate(${Math.atan2(dy, dx)}rad)`,
        },
    };
});

onMounted(() => {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButton.value?.focus({ preventScroll: true });
});
onUnmounted(() => previousFocus?.focus({ preventScroll: true }));

function pick(district: LevelId) {
    const entry = access.value[district];
    if (!entry.open) {
        reason.value = entry.lockKey ? t(entry.lockKey) : null;
        return;
    }
    close();
    if (district !== gameState.levelId) bus.emit('map:travel', { level: district });
}

function close() {
    uiState.mapOpen = false;
}

function applyKeys(event: KeyboardEvent) {
    if (event.key === 'Escape') {
        event.stopPropagation();
        close();
    }
    if (event.key !== 'Tab' || !(event.target instanceof HTMLElement)) return;
    const buttons = event.currentTarget instanceof HTMLElement
        ? event.currentTarget.querySelectorAll('button')
        : [];
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && event.target === first) {
        event.preventDefault();
        last?.focus();
    } else if (!event.shiftKey && event.target === last) {
        event.preventDefault();
        first?.focus();
    }
}
</script>

<template>
    <div class="map-layer" data-test="city-map" @click.self="close">
        <section class="atlas" role="dialog" aria-modal="true" aria-labelledby="city-map-title"
            :style="{ '--terrain': `url(${art}terrain.webp)` }" @keydown="applyKeys">
            <header class="atlas-header">
                <h2 id="city-map-title">{{ t('map.title') }}</h2>
                <button ref="closeButton" type="button" class="close" :aria-label="t('map.close')"
                    data-test="map-close" @click="close">×</button>
            </header>

            <div class="board">
                <div class="roads" aria-hidden="true">
                    <span v-for="road in roads" :key="road.destination" class="road" :style="road.style"
                        :class="{ 'road-open': access[road.origin].open && access[road.destination].open }"></span>
                </div>
                <div v-for="district in DISTRICT_ORDER" :key="district" class="place"
                    :class="{ square: district === 'SQUARE', current: district === gameState.levelId, locked: !access[district].open }"
                    :style="{ left: `${districts[district].x}px`, top: `${districts[district].y}px` }">
                    <button type="button" class="landmark" :data-test="`map-${district}`"
                        :aria-current="district === gameState.levelId ? 'location' : undefined"
                        :aria-label="!access[district].open ? `${t(`map.${district}`)} · ${t('map.locked')}` : undefined"
                        @click="pick(district)">
                        <img class="landmark-art" :src="`${art}${districts[district].art}.webp`" alt="" draggable="false">
                        <span class="name">{{ t(`map.${district}`) }}</span>
                        <span v-if="!access[district].open" class="lock" aria-hidden="true"></span>
                    </button>
                    <div v-if="district === gameState.levelId" class="party-marker" data-test="map-party-marker" aria-hidden="true">
                        <img :src="`${art}ksyusha-spitz.webp`" alt="" draggable="false">
                        <span class="marker-pin"></span>
                    </div>
                </div>
            </div>

            <footer class="atlas-footer">
                <div class="location">
                    <span class="location-dot" aria-hidden="true"></span>
                    <span>{{ t('map.here') }}</span>
                    <strong>{{ t(`map.${gameState.levelId}`) }}</strong>
                </div>
                <div class="route-status" aria-live="polite">
                    <span v-if="reason" class="reason" data-test="map-reason">{{ reason }}</span>
                    <template v-else>
                        <span class="legend"><i></i>{{ t('map.route.open') }}</span>
                        <span class="legend legend-closed"><i></i>{{ t('map.route.closed') }}</span>
                    </template>
                </div>
            </footer>
        </section>
    </div>
</template>

<style scoped>
.map-layer {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: rgb(5 11 22 / 78%);
    pointer-events: auto;
}

.atlas {
    position: relative;
    width: 1500px;
    height: 900px;
    box-sizing: border-box;
    overflow: hidden;
    border: 2px solid #876845;
    border-radius: 26px;
    background: linear-gradient(180deg, #102237 0%, #142e3c 48%, #0c1929 100%);
    color: #fff0d4;
    font-family: Georgia, 'Times New Roman', serif;
    box-shadow: 0 32px 100px #02070c, inset 0 0 0 7px #172738;
}

.atlas::before {
    content: '';
    position: absolute;
    inset: 8px;
    border: 1px solid #ab885352;
    border-radius: 18px;
    pointer-events: none;
    z-index: 3;
}

.atlas-header {
    height: 128px;
    padding: 0 52px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid #ab885370;
    background: linear-gradient(100deg, #192e40, #101c2c);
}

h2 {
    margin: 0;
    font-size: 58px;
    line-height: 1;
    font-weight: normal;
    letter-spacing: -.025em;
}

.close {
    display: grid;
    place-items: center;
    width: 68px;
    height: 68px;
    padding: 0 0 4px;
    border: 1px solid #af8d62;
    border-radius: 50%;
    background: #1b2c3d;
    color: #fff0d4;
    font: 50px/1 Georgia, serif;
    cursor: pointer;
}

.close:hover { background: #334559; }
.close:focus-visible, .landmark:focus-visible { outline: 4px solid #fff3cc; outline-offset: 6px; }

.board {
    position: relative;
    width: 1360px;
    height: 660px;
    margin: 0 auto;
    isolation: isolate;
}

.board::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 0 -68px;
    background:
        radial-gradient(ellipse at 50% 53%, #dd9d5838, transparent 39%),
        linear-gradient(90deg, #0d1b2ad4, #1025384d 22%, #10253852 80%, #0d1b2acc),
        var(--terrain) center 52% / cover no-repeat;
}

.roads { position: absolute; inset: 0; pointer-events: none; }
.road {
    position: absolute;
    height: 4px;
    transform-origin: 0 50%;
    border-top: 3px dashed #c5d6e0a1;
    filter: drop-shadow(0 1px 3px #081321);
}
.road-open {
    border-top-style: solid;
    border-top-color: #eaca8c;
    filter: drop-shadow(0 0 5px #f4ba655c);
}

.place {
    position: absolute;
    width: 228px;
    height: 142px;
    transform: translate(-50%, -50%);
}
.place.square { width: 300px; height: 196px; }
.place.current, .place:focus-within { z-index: 1; }

.landmark {
    position: relative;
    display: block;
    overflow: hidden;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 2px solid #af895d;
    border-radius: 14px;
    background: #1d3448;
    color: #fff0d4;
    font: 24px/1.1 Georgia, serif;
    cursor: pointer;
    box-shadow: 0 10px 24px #060e18b3;
    transition: border-color .2s, box-shadow .2s;
}

.landmark-art { display: block; width: 100%; height: 100%; object-fit: cover; }
.landmark::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, transparent 25%, #08132148 47%, #081321 100%);
    pointer-events: none;
}
.landmark:hover { border-color: #fff0bc; box-shadow: 0 0 22px #efca8066; }
.square .landmark { border-color: #e9bd7a; font-size: 33px; box-shadow: 0 0 34px #ffc87e44, 0 14px 28px #060e18b3; }
.locked .landmark { border-color: #8296a3; color: #ecedf2; }
.locked .landmark-art { filter: saturate(.48) brightness(.77); }
.current .landmark { border-color: #fff1bd; box-shadow: 0 0 0 3px #c88d57, 0 0 30px #f8c6778c; }
.name { position: absolute; z-index: 1; inset: auto 3px 13px; text-align: center; line-height: 1.12; text-shadow: 0 2px 6px #000; }

.lock {
    position: absolute;
    z-index: 1;
    right: 12px;
    top: 17px;
    width: 15px;
    height: 13px;
    border-radius: 3px;
    background: #e3eaf1;
    box-shadow: 0 2px 5px #07111e;
}
.lock::before {
    content: '';
    position: absolute;
    left: 3px;
    top: -8px;
    width: 9px;
    height: 10px;
    border: 2px solid #e3eaf1;
    border-radius: 7px 7px 0 0;
    box-sizing: border-box;
}

.party-marker {
    position: absolute;
    z-index: 2;
    top: -49px;
    right: -49px;
    width: 117px;
    height: 132px;
    pointer-events: none;
    display: grid;
    justify-items: center;
    align-content: end;
    filter: drop-shadow(0 4px 5px #070d18) drop-shadow(0 0 6px #ffe2aa8c);
}
.party-marker img {
    width: 117px;
    height: 116px;
    object-fit: contain;
    object-position: center bottom;
    transform-origin: 50% 100%;
    animation: marker-idle 3.8s ease-in-out infinite;
}
.marker-pin {
    width: 11px;
    height: 11px;
    margin-top: 3px;
    background: #ffdf97;
    transform: rotate(45deg);
    box-shadow: 0 0 8px #f4c27a;
}

.atlas-footer {
    height: 106px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 28px;
    padding: 0 48px;
    box-sizing: border-box;
    border-top: 1px solid #ab885370;
    background: #101e2e;
    font-size: 25px;
}
.location, .route-status, .legend { display: flex; align-items: center; gap: 15px; }
.location { flex-shrink: 0; }
.location > span:nth-child(2) { color: #c4ab86; }
.location strong { font-weight: normal; }
.location-dot { width: 11px; height: 11px; background: #ffdf97; transform: rotate(45deg); box-shadow: 0 0 9px #f4c27a; }
.route-status { gap: 28px; color: #e0d9ce; }
.legend { white-space: nowrap; }
.legend i { width: 34px; border-top: 3px solid #eaca8c; }
.legend-closed i { border-top: 3px dashed #c5d6e0a1; }
.reason { color: #ffe2aa; text-align: right; }

@keyframes marker-idle {
    0%, 100% { transform: translateY(0) rotate(-1deg); }
    50% { transform: translateY(-5px) rotate(1deg); }
}
@media (prefers-reduced-motion: reduce) {
    .party-marker img { animation: none; }
    .landmark { transition: none; }
}
</style>
