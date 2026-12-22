<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { DISTRICT_ORDER, type LevelId } from '../game/data/types';
import { districtAccess } from '../game/map/cityAccess';
import { gameState } from '../state/gameState';
import CloseButton from './CloseButton.vue';
import { vGameScroll } from './gameScroll';
import { uiState } from './uiState';

const t = (key: string) => getGameData()!.texts.t(key);
const art = `${import.meta.env.BASE_URL}assets/img/city-map/`;
const access = computed(() => districtAccess(gameState));
const reason = ref<string | null>(null);
const closeButton = ref<InstanceType<typeof CloseButton> | null>(null);
let previousFocus: HTMLElement | null = null;

type MapPoint = [x: number, y: number];

// Entrances and pedestrian routes are measured on the 1774 × 887 illustration.
const districts: Record<LevelId, MapPoint> = {
    HOME: [325, 443],
    CHAPEL: [750, 280],
    SQUARE: [780, 565],
    FAIR: [1085, 755],
    FACTORY: [635, 798],
    STATION: [455, 222],
    FOREST: [1375, 465],
    CAVE: [1628, 226],
};

const westSide: MapPoint[] = [[701, 555], [645, 535], [609, 502], [601, 455]];
const southStreet: MapPoint[] = [[754, 616], [754, 672]];
const routes: { origin: LevelId; destination: LevelId; points: MapPoint[] }[] = [
    { origin: 'SQUARE', destination: 'HOME', points: [...westSide, [527, 448], [428, 447]] },
    { origin: 'SQUARE', destination: 'CHAPEL', points: [[858, 542], [914, 497], [927, 452], [890, 409], [828, 365], [765, 329]] },
    { origin: 'SQUARE', destination: 'STATION', points: [...westSide, [572, 421], [608, 382], [631, 342], [599, 296], [525, 251]] },
    { origin: 'SQUARE', destination: 'FACTORY', points: [...southStreet, [737, 740], [700, 779]] },
    { origin: 'SQUARE', destination: 'FAIR', points: [...southStreet, [799, 722], [875, 754], [984, 771]] },
    { origin: 'SQUARE', destination: 'FOREST', points: [[875, 561], [955, 524], [1042, 490], [1153, 483], [1255, 484], [1326, 472]] },
    { origin: 'FOREST', destination: 'CAVE', points: [[1415, 418], [1460, 372], [1523, 334], [1563, 283], [1589, 245]] },
];

function boardPoint([x, y]: MapPoint): MapPoint {
    return [x * 1496 / 1774 - 68, y * 660 / 887];
}

const positions = Object.fromEntries(DISTRICT_ORDER.map(district => [district, boardPoint(districts[district])])) as Record<LevelId, MapPoint>;

const roads = routes.map(({ origin, destination, points }) => {
    const path = [districts[origin], ...points, districts[destination]].map(boardPoint);
    return {
        origin, destination,
        segments: path.slice(1).map(([x, y], i) => {
            const [fromX, fromY] = path[i];
            return {
                left: `${fromX}px`,
                top: `${fromY}px`,
                width: `${Math.hypot(x - fromX, y - fromY)}px`,
                transform: `rotate(${Math.atan2(y - fromY, x - fromX)}rad)`,
            };
        }),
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
    <div class="ui-scrim" data-test="city-map" @click.self="close">
        <section v-game-scroll class="atlas" role="dialog" aria-modal="true" aria-labelledby="city-map-title"
            @keydown="applyKeys">
            <header class="atlas-header">
                <h2 id="city-map-title">{{ t('map.title') }}</h2>
                <CloseButton ref="closeButton" :label="t('map.close')" data-test="map-close" @click="close" />
            </header>

            <div class="board">
                <img class="townscape" :src="`${art}town-and-forest.webp`" alt="" draggable="false">
                <div class="roads" aria-hidden="true">
                    <div v-for="road in roads" :key="road.destination" class="road"
                        :class="{ 'road-open': access[road.origin].open && access[road.destination].open }">
                        <span v-for="(segment, i) in road.segments" :key="i" :style="segment"></span>
                    </div>
                </div>
                <span class="gate-label">{{ t('map.gate') }}</span>
                <div v-for="district in DISTRICT_ORDER" :key="district" class="place"
                    :class="{ square: district === 'SQUARE', current: district === gameState.levelId, locked: !access[district].open }"
                    :style="{ left: `${positions[district][0]}px`, top: `${positions[district][1]}px` }">
                    <button type="button" class="landmark" :data-test="`map-${district}`"
                        :aria-current="district === gameState.levelId ? 'location' : undefined"
                        :aria-label="!access[district].open ? `${t(`map.${district}`)} · ${t('map.locked')}` : undefined"
                        @click="pick(district)">
                        <span class="waypoint" aria-hidden="true"></span>
                        <span class="name">
                            <span v-if="!access[district].open" class="lock" aria-hidden="true"></span>
                            {{ t(`map.${district}`) }}
                        </span>
                    </button>
                    <div v-if="district === gameState.levelId" class="party-marker" data-test="map-party-marker" aria-hidden="true">
                        <img :src="`${art}ksyusha-spitz.webp`" alt="" draggable="false">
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
.atlas {
    position: relative;
    width: 1500px;
    max-height: 100%;
    box-sizing: border-box;
    overflow: hidden auto;
    border: 4px solid var(--ui-brass);
    border-radius: 24px;
    background: #2c0d17;
    color: var(--ui-cream);
    box-shadow: 0 32px 100px #02070c, inset 0 0 0 7px #3e1d12;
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
    min-height: max(144px, calc(var(--min-touch) + var(--ui-space-32)));
    box-sizing: border-box;
    padding: 0 var(--ui-space-48);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--ui-space-32);
    border-bottom: 1px solid #ab885370;
    background: linear-gradient(100deg, #642836, #2c0d17);
}

h2 {
    margin: 0;
    font-size: 48px;
    line-height: 1;
    font-weight: 750;
    font-variation-settings: var(--ui-display-style);
    color: var(--ui-gold);
}

.landmark:focus-visible { outline-offset: 6px; }

.board {
    position: relative;
    width: 1360px;
    height: 660px;
    padding-bottom: var(--ui-space-24);
    margin: 0 auto;
    isolation: isolate;
}

.townscape {
    position: absolute;
    inset: 0 -68px;
    width: 1496px;
    height: 660px;
    object-fit: fill;
    pointer-events: none;
}

.roads { position: absolute; inset: 0; pointer-events: none; }
.road span {
    position: absolute;
    height: 0;
    transform-origin: left center;
    border-top: 3px dashed #e2ecfab8;
    filter: drop-shadow(0 1px 2px #0a162b);
}
.road-open { position: relative; z-index: 1; }
.road-open span {
    border-top-style: solid;
    border-top-color: #ffe2a6;
    filter: drop-shadow(0 0 4px #a44f24);
}

.place { position: absolute; transform: translate(-50%, -10px); }
.place.current, .place:focus-within { z-index: 1; }

.landmark {
    display: grid;
    align-content: start;
    justify-items: center;
    gap: 7px;
    padding: 0;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: var(--ui-cream);
    font-size: 30px;
    line-height: 1.1;
    cursor: var(--cursor-action);
}

.waypoint {
    width: 20px;
    height: 20px;
    border: 3px solid #fff0bc;
    border-radius: 50%;
    box-sizing: border-box;
    background: #95643b;
    box-shadow: 0 0 0 4px #402530b8, 0 0 12px #ffba68;
}

.name {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 8px 14px;
    border: 1px solid #d5ab73;
    border-radius: 8px;
    background: #181c30eb;
    box-shadow: 0 3px 8px #081120b3;
    white-space: nowrap;
    transition: background .2s, color .2s;
}

.landmark:hover .name, .current .name { color: var(--ui-ink); background: var(--ui-gold); }
.square .name { font-size: 34px; border-width: 2px; }
.locked .name { border-color: #acbbd3; color: #eef4ff; background: #17243dec; }
.locked .landmark:hover .name { color: #eef4ff; background: #385273; }
.locked .waypoint { background: #354d73; border-color: #d3ddf2; box-shadow: 0 0 0 4px #192941c4; }
.current .waypoint { background: #ffdb8d; box-shadow: 0 0 0 5px #9a5d39, 0 0 18px #ffebaa; }

.lock {
    position: relative;
    width: 13px;
    height: 10px;
    margin-top: 4px;
    border-radius: 2px;
    background: currentColor;
}
.lock::before {
    content: '';
    position: absolute;
    left: 2px;
    top: -6px;
    width: 9px;
    height: 8px;
    border: 2px solid currentColor;
    border-radius: 5px 5px 0 0;
    box-sizing: border-box;
}

.gate-label {
    position: absolute;
    left: 923px;
    top: 267px;
    transform: translateX(-50%);
    padding: 4px 9px;
    border-radius: 4px;
    background: #192338dd;
    color: #e7e8ee;
    font-size: 24px;
    pointer-events: none;
}

.party-marker {
    position: absolute;
    bottom: calc(100% - 13px);
    left: 50%;
    width: 100px;
    height: 108px;
    transform: translateX(-50%);
    pointer-events: none;
    filter: drop-shadow(0 4px 5px #070d18) drop-shadow(0 0 5px #ffe2aa86);
}

.party-marker img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: center bottom;
    transform-origin: 50% 100%;
    animation: marker-idle 3.8s ease-in-out infinite;
}

.atlas-footer {
    min-height: 116px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--ui-space-32);
    padding: var(--ui-space-24) var(--ui-space-48);
    box-sizing: border-box;
    border-top: 1px solid #ab885370;
    background: #2c0d17;
    font-size: 28px;
}
.location, .route-status, .legend { display: flex; align-items: center; gap: var(--ui-space-16); }
.location { flex-shrink: 0; }
.location > span:nth-child(2) { color: #c4ab86; }
.location strong { font-weight: 700; }
.location-dot { width: 11px; height: 11px; background: #ffdf97; transform: rotate(45deg); box-shadow: 0 0 9px #f4c27a; }
.route-status { gap: var(--ui-space-32); color: #e0d9ce; }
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
    .name { transition: none; }
}
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .atlas { overscroll-behavior: contain; }
    .atlas-header { position: sticky; top: 0; z-index: 4; min-height: calc(var(--min-touch) + 16px); padding: 8px 24px; }
    h2 { font-size: var(--mobile-title); }
    .atlas-footer { flex-wrap: wrap; padding: 16px 24px; font-size: var(--mobile-small); gap: 12px; }
    .route-status { flex-wrap: wrap; gap: 12px; }
    .landmark { font-size: max(30px, calc(var(--min-touch) * .25)); }
    .square .name { font-size: inherit; }
    .gate-label { font-size: var(--mobile-small); }
    .name { padding: 8px; }
}
</style>
