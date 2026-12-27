<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { DISTRICT_ORDER, type FlagId, type LevelId } from '../game/data/types';
import { discovered, districtAccess, SHORTCUTS, travelStatus } from '../game/map/cityAccess';
import { mapLife, type MapSight } from '../game/map/cityLife';
import { BAR_DOOR, BAR_PATH, LANES, MAP_SIZE, PLACES, pointAlong, ROUTES, SERVICE_PATH, walkMs, walkPath, type MapPoint } from '../game/map/cityRoutes';
import { gameState } from '../state/gameState';
import CloseButton from './CloseButton.vue';
import { vGameScroll } from './gameScroll';
import { uiState } from './uiState';

const t = (key: string) => getGameData()!.texts.t(key);
const art = `${import.meta.env.BASE_URL}assets/img/city-map/`;
const access = computed(() => districtAccess(gameState));
const districts = DISTRICT_ORDER.filter(level => discovered(gameState, level));
const directory = ref(false);
const selected = ref<LevelId>(gameState.levelId);
const here = computed(() => SHORTCUTS[gameState.levelId].includes(gameState.screenId ?? '')
    ? t(`map.${gameState.levelId}.${gameState.screenId}`) : t(`map.${gameState.levelId}`));
const available = (level: LevelId) => districts.includes(level) && access.value[level].open;
const reason = ref<string | null>(null);
const closeButton = ref<InstanceType<typeof CloseButton> | null>(null);
let previousFocus: HTMLElement | null = null;

const has = (flag: FlagId) => gameState.hasFlag(flag);
// Снимок при открытии: пометка «уже видели» не должна обрывать загорание.
const life = mapLife(flag => {
    if (flag === 'FAIR_LIT' && !districts.includes('FAIR')) return false;
    if (flag === 'FACTORY_VALVE_ON' && !districts.includes('FACTORY')) return false;
    if (flag === 'GATES_OPEN' && !districts.includes('FOREST')) return false;
    if (flag === 'CAVE_FOUND' && !districts.includes('CAVE')) return false;
    return has(flag);
});
const sight = (name: MapSight) => ({ awake: life.awake.includes(name), fresh: life.fresh.includes(name) });

/** Куда можно нажать, кроме таблички: сам район на рисунке. */
const areas: Record<LevelId, string> = {
    HOME: '0,300 60,240 240,225 300,290 420,250 560,310 590,370 440,430 300,450 120,500 0,480',
    CHAPEL: '665,290 640,200 700,110 705,60 740,5 780,60 785,120 850,190 840,290 760,320',
    SQUARE: '580,470 620,400 700,360 770,305 840,360 930,400 970,470 930,530 780,565 620,530',
    FAIR: '805,640 930,595 1108,555 1240,585 1335,630 1335,712 1290,765 1060,812 930,798 825,735',
    FACTORY: '85,640 135,570 300,555 440,525 600,580 695,640 710,730 685,782 440,810 230,818 100,742',
    STATION: '85,190 130,110 210,60 400,20 640,20 655,110 510,190 440,220 300,240 120,215',
    FOREST: '1085,370 1260,330 1480,350 1640,560 1560,700 1400,700 1290,510 1200,505 1085,465',
    CAVE: '1480,180 1520,90 1640,50 1740,110 1730,200 1640,240 1540,220',
};
const pointed = ref<LevelId | null>(null);

/** Место на рисунке → проценты его слоя. */
const place = (x: number, y: number, width?: number, height?: number) => ({
    left: `${x / MAP_SIZE.width * 100}%`, top: `${y / MAP_SIZE.height * 100}%`,
    ...(width && height ? { width: `${width / MAP_SIZE.width * 100}%`, height: `${height / MAP_SIZE.height * 100}%` } : {}),
});
// Углы вырезок печатает tools/assets/make_city_map.py
const lights = [
    { name: 'fair', style: place(763, 519, 616, 333) },
    { name: 'factory', style: place(45, 472, 704, 384) },
] as const;
const windows = [[60, 360], [245, 415], [500, 330], [380, 80], [747, 235], [905, 60], [975, 325], [35, 520]].map(([x, y]) => place(x, y));
const chimneys = [{ at: place(128, 130), factory: false }, { at: place(150, 568), factory: true }, { at: place(240, 575), factory: true }];

function boardPoint([x, y]: MapPoint): MapPoint {
    return [x * 1496 / MAP_SIZE.width - 68, y * 660 / MAP_SIZE.height];
}

const positions = Object.fromEntries(DISTRICT_ORDER.map(district => [district, boardPoint(PLACES[district])])) as Record<LevelId, MapPoint>;

const lanes = has('FACTORY_PRYANYA_RODE') ? LANES : [];
const barStatus = travelStatus(gameState, 'SQUARE', 'bar');
const service = has('FACTORY_PRYANYA_RODE') && barStatus === 'open';
const [barX, barY] = boardPoint(BAR_DOOR);
const inBar = gameState.levelId === 'SQUARE' && gameState.screenId === 'bar';
const roads = [...ROUTES, ...lanes].map(({ origin, destination, points }) => {
    const path = [PLACES[origin], ...points, PLACES[destination]].map(boardPoint);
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

const party = ref<{ at: MapPoint; facing: 1 | -1 }>({ at: inBar ? BAR_DOOR : PLACES[gameState.levelId], facing: 1 });
const partyStyle = computed(() => {
    const [x, y] = boardPoint(party.value.at);
    return { left: `${x}px`, top: `${y}px` };
});
/** Куда бежит фигурка; null — стоит. */
type Target = { level: LevelId; screen?: string };
const running = ref<Target | null>(null);
let frame = 0;

function arrive(target: Target) {
    cancelAnimationFrame(frame);
    close();
    bus.emit('map:travel', target);
}

function choosePlace(screen: string) {
    const level = selected.value;
    if (running.value) return;
    if (level === gameState.levelId && screen === gameState.screenId) return close();
    if (travelStatus(gameState, level, screen) === 'hidden') {
        reason.value = t(`map.path.${level}.${screen}`);
        return;
    }
    directory.value = false;
    travel(level, screen);
}

function pickBar() {
    if (running.value) return arrive(running.value);
    if (inBar) return close();
    if (barStatus === 'hidden') {
        reason.value = t('map.path.SQUARE.bar');
        return;
    }
    travel('SQUARE', 'bar');
}

function pathFromBar(district: LevelId): MapPoint[] {
    if (service && district === 'FACTORY') return [...SERVICE_PATH];
    if (district === 'HOME') return [BAR_DOOR, PLACES.HOME];
    return [...BAR_PATH].reverse().concat(walkPath('SQUARE', district, lanes).slice(1));
}

function travel(district: LevelId, screen?: string) {
    const target = { level: district, screen };
    const toBar = district === 'SQUARE' && screen === 'bar';
    if ((district === gameState.levelId && inBar === toBar) || travelStatus(gameState, district, screen) === 'held'
        || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return arrive(target);
    const path = inBar ? pathFromBar(district) : toBar ? pathFromBar(gameState.levelId).reverse()
        : walkPath(gameState.levelId, district, lanes);
    const duration = walkMs(path);
    const start = performance.now();
    running.value = target;
    const step = (now: number) => {
        const t = Math.max(0, now - start) / duration;
        if (t >= 1) return arrive(target);
        party.value = pointAlong(path, t);
        frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
}

onMounted(() => {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButton.value?.focus({ preventScroll: true });
    life.seen.forEach(flag => gameState.setFlag(flag));
});
onUnmounted(() => {
    cancelAnimationFrame(frame);
    previousFocus?.focus({ preventScroll: true });
});

function pick(district: LevelId) {
    if (running.value) return arrive(running.value);   // повторный клик — сразу на месте
    const entry = access.value[district];
    if (!entry.open) {
        reason.value = entry.lockKey ? t(entry.lockKey) : null;
        return;
    }
    if (!districts.includes(district)) {
        reason.value = t(`map.path.${district}`);
        return;
    }
    directory.value = false;
    if (district === gameState.levelId && !SHORTCUTS[district].includes(gameState.screenId ?? '')) close();
    else travel(district);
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
        ? event.currentTarget.querySelectorAll<HTMLElement>('button, select:enabled')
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
                <button type="button" class="directory-toggle" :disabled="!!running" data-test="map-shortcuts"
                    @click="directory = !directory; reason = null">{{ t(directory ? 'map.overview' : 'map.places') }}</button>
                <CloseButton ref="closeButton" :label="t('map.close')" data-test="map-close" @click="close" />
            </header>

            <div v-if="directory" class="directory">
                <nav>
                    <button v-for="level in DISTRICT_ORDER" :key="level" type="button" :class="{ chosen: selected === level }"
                        @click="selected = level; reason = null">{{ t('map.' + level) }}</button>
                </nav>
                <div class="stops">
                    <button type="button" class="entry" @click="pick(selected)">
                        {{ t('map.' + selected) }}
                        <small>{{ available(selected) ? '→' : t('map.visit') }}</small>
                    </button>
                    <button v-for="screen in SHORTCUTS[selected]" :key="screen" type="button"
                        :class="{ unseen: travelStatus(gameState, selected, screen) === 'hidden' }"
                        :data-place="screen" :data-test="`travel-${selected}-${screen}`" @click="choosePlace(screen)">
                        {{ t(`map.${selected}.${screen}`) }}
                        <small v-if="selected === gameState.levelId && gameState.screenId === screen">{{ t('map.here') }}</small>
                        <small v-else-if="travelStatus(gameState, selected, screen) === 'hidden'">{{ t(`map.path.${selected}.${screen}`) }}</small>
                        <small v-else>→</small>
                    </button>
                </div>
            </div>
            <div v-else class="board">
                <div class="townscape">
                    <img class="town" :src="`${art}town-dark.webp`" alt="" draggable="false">
                    <img :src="`${art}bar.webp`" :style="place(366, 282, 214, 158)" alt="" draggable="false">
                    <template v-for="light in lights" :key="light.name">
                        <img v-if="sight(light.name).awake" class="lit" :class="sight(light.name)" :src="`${art}${light.name}-lit.webp`"
                            :style="light.style" alt="" draggable="false">
                    </template>
                    <div v-if="districts.includes('FAIR')" class="carousel" :class="sight('fair')" :style="place(1184, 672, 112, 66)">
                        <i v-for="i in 4" :key="i" :style="{ '--turn': `${-(i - 1) * 2}s`, backgroundPositionX: `${(i - 1) / 3 * 100}%`,
                            backgroundImage: `url(${art}carousel-horses.webp)` }"></i>
                    </div>
                    <img v-if="sight('star').awake" class="star" :class="sight('star')" :src="`${art}../props/prop_tree_star_lit.png`"
                        :style="place(770, 316)" alt="" draggable="false">
                    <i v-for="(at, i) in windows" :key="i" class="window" :style="{ ...at, animationDelay: `${-i * 1.3}s` }"></i>
                    <template v-for="(chimney, i) in chimneys" :key="i">
                        <div v-if="!chimney.factory || sight('factory').awake" class="chimney" :class="{ fresh: chimney.factory && sight('factory').fresh }"
                            :style="chimney.at"><i></i><i></i><i></i></div>
                    </template>
                    <div v-if="!sight('forest').awake || sight('forest').fresh" class="fog fog-forest" :class="sight('forest')"></div>
                    <div v-if="!sight('cave').awake || sight('cave').fresh" class="fog fog-cave" :class="sight('cave')"></div>
                    <svg :viewBox="`0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`" preserveAspectRatio="none" aria-hidden="true">
                        <defs>
                            <radialGradient id="map-area-glow">
                                <stop offset="0" stop-color="#ffe9b0" stop-opacity=".5" />
                                <stop offset="1" stop-color="#ffd890" stop-opacity="0" />
                            </radialGradient>
                            <linearGradient id="mist-sky" x2="0" y2="1">
                                <stop stop-color="#324774" />
                                <stop offset=".55" stop-color="#667fb5" />
                                <stop offset="1" stop-color="#9caed5" />
                            </linearGradient>
                            <filter id="map-mist" x="-60%" y="-60%" width="220%" height="220%">
                                <feGaussianBlur stdDeviation="23" />
                            </filter>
                        </defs>
                        <polygon v-for="district in DISTRICT_ORDER.filter(d => !districts.includes(d))" :key="`mist-${district}`"
                            :points="areas[district]" fill="url(#mist-sky)" stroke="url(#mist-sky)" stroke-width="85" stroke-linejoin="round"
                            opacity=".46" filter="url(#map-mist)" />
                        <polygon v-for="district in DISTRICT_ORDER" :key="district" class="area" :data-test="`map-area-${district}`"
                            :class="{ pointed: pointed === district }" :points="areas[district]"
                            @pointerenter="pointed = district" @pointerleave="pointed = null" @click="pick(district)" />
                        <polygon class="area" points="378,345 410,302 482,290 561,320 568,392 477,430 383,422" @click="pickBar" />
                        <polyline v-if="service" :points="SERVICE_PATH.map(p => p.join(',')).join(' ')" fill="none"
                            stroke="#ffe2a6" stroke-width="4" stroke-dasharray="9 6" pointer-events="none" />
                    </svg>
                </div>
                <div class="roads" aria-hidden="true">
                    <div v-for="road in roads" :key="road.origin + road.destination" class="road"
                        :class="{ 'road-open': available(road.origin) && available(road.destination) }">
                        <span v-for="(segment, i) in road.segments" :key="i" :style="segment"></span>
                    </div>
                </div>
                <div v-for="district in DISTRICT_ORDER" :data-level="district" :key="district" class="place"
                    :class="{ square: district === 'SQUARE', current: district === gameState.levelId && !inBar, locked: !available(district) }"
                    :style="{ left: `${positions[district][0]}px`, top: `${positions[district][1]}px` }">
                    <button type="button" class="landmark" :data-test="`map-${district}`"
                        :aria-current="district === gameState.levelId && !inBar ? 'location' : undefined"
                        :aria-label="!available(district) ? `${t(`map.${district}`)} · ${t('map.locked')}` : undefined"
                        @pointerenter="pointed = district" @pointerleave="pointed = null"
                        @focus="pointed = district" @blur="pointed = null" @click="pick(district)">
                        <span class="waypoint" aria-hidden="true"></span>
                        <span class="name">
                            <span v-if="!available(district)" class="lock" aria-hidden="true"></span>
                            {{ t(`map.${district}`) }}
                        </span>
                    </button>
                </div>
                <div class="place bar" :class="{ current: inBar, locked: barStatus === 'hidden' }" :style="{ left: barX + 'px', top: barY + 'px' }">
                    <button type="button" class="landmark" data-test="map-bar" :aria-current="inBar ? 'location' : undefined"
                        @click="pickBar">
                        <span class="waypoint" aria-hidden="true"></span>
                        <span class="name"><span v-if="barStatus === 'hidden'" class="lock" aria-hidden="true"></span>{{ t('map.SQUARE.bar') }}</span>
                    </button>
                </div>
                <div class="party-marker" :class="{ running }" :style="partyStyle" data-test="map-party-marker" aria-hidden="true">
                    <div :style="{ transform: `scaleX(${party.facing})` }"><img :src="`${art}ksyusha-spitz.webp`" alt="" draggable="false"></div>
                </div>
            </div>

            <footer class="atlas-footer">
                <div class="location">
                    <span class="location-dot" aria-hidden="true"></span>
                    <span>{{ t('map.here') }}</span>
                    <strong>{{ here }}</strong>
                </div>
                <div class="route-status" aria-live="polite">
                    <span v-if="reason" class="reason" data-test="map-reason">{{ reason }}</span>
                    <span v-else-if="directory">{{ t('map.first') }}</span>
                    <template v-else>
                        <span class="legend"><i></i>{{ t('map.route.open') }}</span>
                        <span v-if="roads.some(r => !available(r.destination))" class="legend legend-closed"><i></i>{{ t('map.route.closed') }}</span>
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

.directory-toggle, .directory button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    background: #192439;
    border: 2px solid #906b48;
    border-radius: 14px;
    color: #ffebbc;
    padding: 14px 22px;
    font: inherit;
    font-size: 30px;
    text-align: left;
    cursor: var(--cursor-action);
}
.directory-toggle { margin-left: auto; padding: 18px 36px; }
.directory { display: grid; grid-template-columns: 390px 1fr; min-height: 684px; background: #101c30; }
.directory nav, .stops { display: grid; align-content: start; gap: 10px; padding: 24px; }
.directory nav { background: #241623; }
.directory nav button { min-height: 68px; padding: 8px 14px; font-size: 28px; }
.stops { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.stops button { flex-wrap: wrap; gap: 6px; min-height: 88px; padding: 12px 18px; font-size: 28px; }
.stops .entry { grid-column: 1 / -1; color: var(--ui-gold); font-size: 36px; }
.stops .unseen { color: #c3d6e8; border-style: dashed; border-color: #69839d; }
.stops small { font-size: 23px; opacity: .87; }
.stops .unseen small { width: 100%; line-height: 1.15; }
.directory .chosen, .directory button:hover, .directory-toggle:hover { background: var(--ui-gold); color: var(--ui-ink); }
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
    overflow: hidden;
}
.townscape > * { position: absolute; pointer-events: none; }
.town, .townscape svg { inset: 0; width: 100%; height: 100%; }
.area { fill: transparent; pointer-events: all; cursor: var(--cursor-action); }
.area.pointed { fill: url(#map-area-glow); }

/* Случилось с прошлого раза: загорается на глазах */
.lit.fresh, .star.fresh, .chimney.fresh, .carousel.fresh { animation: map-wake 2s .6s both; }

.star { width: 44px; transform: translate(-50%, -50%); filter: drop-shadow(0 0 10px #ffd980); }

.carousel { overflow: hidden; }
.carousel i {
    position: absolute;
    left: 50%;
    bottom: 4%;
    height: 122%;
    aspect-ratio: 205 / 400;
    background-size: 400% 100%;
    animation: map-carousel 8s linear infinite;
    animation-delay: var(--turn);
}
.carousel:not(.awake) { filter: brightness(.3) saturate(.5); }
.carousel:not(.awake) i { animation-play-state: paused; }

.window {
    width: 46px;
    height: 40px;
    transform: translate(-50%, -50%);
    background: radial-gradient(closest-side, #ffca6470, #ffb04000);
    animation: map-window 5.2s ease-in-out infinite;
}

.chimney { width: 0; height: 0; }
.chimney i {
    position: absolute;
    left: -12px;
    top: -20px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: radial-gradient(closest-side, #dcd8ecb0, #aab0d400);
    animation: map-smoke 5.4s linear infinite;
}
.chimney i:nth-child(2) { animation-delay: -1.8s; }
.chimney i:nth-child(3) { animation-delay: -3.6s; }

.fog-forest {
    inset: 0 0 0 60%;
    background:
        radial-gradient(ellipse 52% 40% at 78% 18%, #93a6d8f2 35%, #7086c400),
        radial-gradient(ellipse 60% 44% at 66% 48%, #8699cfeb 30%, #6379b800),
        radial-gradient(ellipse 58% 42% at 88% 82%, #8fa2d5ee 35%, #6b81c000),
        radial-gradient(ellipse 40% 30% at 42% 14%, #7f93cbd9 25%, #5f75b400);
}
.fog-cave { inset: 0 0 62% 78%; background: radial-gradient(ellipse 58% 62% at 58% 45%, #97a9daf5 45%, #7086c400); }
.fog:not(.awake) { animation: map-fog 9s ease-in-out infinite alternate; }
.fog.fresh { animation: map-fog-lift 2.4s .5s ease-in both; }

.roads { isolation: isolate; position: absolute; inset: 0; pointer-events: none; }
.road span {
    position: absolute;
    height: 0;
    transform-origin: left center;
    border-top: 3px dashed #e2ecfab8;
    filter: drop-shadow(0 1px 2px #0a162b);
}
.road-open span {
    border-top-style: solid;
    border-top-color: #ffe2a6;
    filter: drop-shadow(0 0 4px #a44f24);
}

.place { position: absolute; transform: translate(-50%, -10px); }
.place.current, .place:focus-within { z-index: 1; }

.landmark {
    display: grid;
    width: 20px;
    grid-template-columns: 20px;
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
    background: #181c30;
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

/* Южная улица проходит слева от названия площади. */
.place[data-level="SQUARE"] .name { transform: translateX(calc(50% + 20px)); }
.bar .landmark { gap: 73px; }
.bar .name { transform: translateX(42px); }
.bar .waypoint::after {
    content: '';
    display: block;
    width: 2px;
    height: 74px;
    margin: 20px auto 0;
    background: currentColor;
    box-shadow: 0 0 4px #181c30;
    transform: rotate(-17deg);
    transform-origin: top;
}
.place[data-level="CHAPEL"] .name,
.place[data-level="STATION"] .name { transform: translateX(calc(-50% - 5px)); }
.place[data-level="CAVE"] .name { transform: translateX(23%); }
.place[data-level="FACTORY"] .name { transform: translate(-12%, -8px); }

.party-marker {
    position: absolute;
    z-index: 2;
    width: 100px;
    height: 108px;
    transform: translate(-50%, calc(-100% + 3px));
    pointer-events: none;
    filter: drop-shadow(0 4px 5px #070d18) drop-shadow(0 0 5px #ffe2aa86);
}
.party-marker div { width: 100%; height: 100%; }
.party-marker img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: center bottom;
    transform-origin: 50% 100%;
    animation: marker-idle 3.8s ease-in-out infinite;
}
.party-marker.running img { animation: marker-run .3s ease-in-out infinite; }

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
@keyframes marker-run {
    0%, 100% { transform: translateY(0) rotate(-4deg); }
    50% { transform: translateY(-11px) rotate(4deg); }
}
@keyframes map-wake {
    0%, 14%, 30% { opacity: 0; }
    8%, 22% { opacity: .75; }
    100% { opacity: 1; }
}
@keyframes map-window { 0%, 100% { opacity: .35; } 45% { opacity: 1; } 60% { opacity: .6; } }
@keyframes map-smoke {
    0% { transform: translate(0, 0) scale(.5); opacity: 0; }
    20% { opacity: .85; }
    100% { transform: translate(64px, -52px) scale(2.3); opacity: 0; }
}
@keyframes map-fog { from { transform: translateX(-8px); } to { transform: translateX(8px); } }
@keyframes map-fog-lift { to { transform: translateX(70px) scale(1.15); opacity: 0; } }
/* Половину круга лошадка едет спереди вправо, половину — в глубине обратно */
@keyframes map-carousel {
    0% { transform: translateX(-190%) scale(.9); z-index: 1; filter: none; }
    25% { transform: translateX(-50%) translateY(3%); }
    49.9% { transform: translateX(90%) scale(.9); z-index: 1; filter: none; }
    50% { transform: translateX(90%) scale(-.76, .76); z-index: 0; filter: brightness(.55); }
    100% { transform: translateX(-190%) scale(-.76, .76); z-index: 0; filter: brightness(.55); }
}
@media (prefers-reduced-motion: reduce) {
    .party-marker img, .townscape * { animation: none !important; }
    .chimney, .fog.fresh { display: none; }
    .carousel i { animation: map-carousel 8s linear var(--turn) paused !important; }
    .name { transition: none; }
}
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .atlas { overscroll-behavior: contain; }
    .atlas-header { position: sticky; top: 0; z-index: 4; min-height: calc(var(--min-touch) + 16px); padding: 8px 24px; }
    h2 { font-size: var(--mobile-title); }
    .atlas-footer { flex-wrap: wrap; padding: 16px 24px; font-size: var(--mobile-small); gap: 12px; }
    .route-status { flex-wrap: wrap; gap: 12px; }
    .landmark { font-size: clamp(30px, calc(var(--min-touch) * .25), 34px); }
    .square .name { font-size: inherit; }
    .place[data-level="CAVE"] .name { transform: translateX(20%); }
    .name { padding: 8px; }
}
</style>
