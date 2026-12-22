<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import type { ItemId } from '../game/data/types';
import { gameState } from '../state/gameState';
import Placeholder from './Placeholder.vue';
import { stageRect } from './stage';
import { uiState } from './uiState';

const props = defineProps<{ inventoryVisible: boolean; hold: boolean }>();
const data = getGameData()!;
const assetRoot = `${import.meta.env.BASE_URL}assets/`;
const SHOW_MS = 1350;
const FLIGHT_MS = 850;

const current = ref<{ itemId: ItemId | null; label: string; src: string } | null>(null);
const art = ref<HTMLElement | null>(null);
const flight = ref<{ dx: number; dy: number; arcX: number; arcY: number; landed: boolean } | null>(null);
const held = computed(() => props.hold || uiState.paused || (!!current.value?.itemId && !props.inventoryVisible));
const flightStyle = computed(() => ({
    '--flight-time': `${FLIGHT_MS}ms`,
    '--dx': `${flight.value?.dx ?? 0}px`,
    '--dy': `${flight.value?.dy ?? 0}px`,
    '--arc-x': `${flight.value?.arcX ?? 0}px`,
    '--arc-y': `${flight.value?.arcY ?? -24}px`,
}));
const items: ItemId[] = [];
let notebookPending = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let disposed = false;

function playNext () {
    if (disposed || held.value || current.value) return;
    if (notebookPending) {
        notebookPending = false;
        current.value = {
            itemId: null,
            label: data.texts.t('ui.notebook.arrive'),
            src: `${assetRoot}img/props/prop_ksyusha_notebook.png`,
        };
    } else {
        if (!props.inventoryVisible) return;
        let itemId = items.shift();
        while (itemId && !gameState.hasItem(itemId)) itemId = items.shift();
        if (!itemId) return;
        const item = data.items[itemId];
        current.value = { itemId, label: data.texts.t(item.nameKey), src: `${assetRoot}${item.icon}` };
    }
    flight.value = null;
    timer = setTimeout(fly, SHOW_MS);
}

function fly () {
    if (!current.value) return;
    const { itemId } = current.value;
    const selector = itemId ? `[data-test="inventory"] [data-item="${itemId}"]` : '[data-test="notebook-btn"]';
    let target = document.querySelector(selector)?.getBoundingClientRect();
    // Телефон: инвентарь закрыт — предмет улетает в кнопку-сумку.
    if (itemId && !target?.width) target = document.querySelector('[data-test="bag"]')?.getBoundingClientRect();
    const image = art.value?.getBoundingClientRect();
    if (target?.width && image) {
        const scale = stageRect.scale || 1;
        const dx = (target.left + target.width / 2 - image.left - image.width / 2) / scale;
        const dy = (target.top + target.height / 2 - image.top - image.height / 2) / scale;
        // На широком экране сначала уходим в левое поле, затем поднимаемся к ячейке.
        const toRail = itemId && stageRect.rails;
        flight.value = { dx, dy, arcX: dx * (toRail ? .82 : .48), arcY: -24, landed: true };
    } else {
        flight.value = { dx: 0, dy: 0, arcX: 0, arcY: -24, landed: false };
    }
    timer = setTimeout(() => {
        current.value = null;
        if (!itemId) {
            uiState.notebookNew = true;
            bus.emit('notebook:arrived');
        }
        void nextTick(playNext);
    }, FLIGHT_MS);
}

const offItem = bus.on('item:arrive', ({ itemId }) => {
    items.push(itemId);
    playNext();
});
const offNotebook = bus.on('notebook:arrive', () => {
    notebookPending = true;
    playNext();
});
watch(() => props.inventoryVisible, playNext);
watch(held, hold => {
    if (hold) {
        clearTimeout(timer);
        flight.value = null;
    } else if (current.value) {
        timer = setTimeout(fly, SHOW_MS);
    } else {
        playNext();
    }
});
onUnmounted(() => {
    disposed = true;
    offItem();
    offNotebook();
    clearTimeout(timer);
});
</script>

<template>
    <div v-if="current && !held" class="arrive-layer" :class="{ flying: flight }" :style="flightStyle"
        :data-test="current.itemId ? 'item-arrive' : 'notebook-arrive'"
    >
        <div class="pickup" role="status">
            <div class="medallion" aria-hidden="true">
                <div class="dial">
                    <i class="spark" /><i class="spark" /><i class="spark" /><i class="spark" />
                </div>
                <div ref="art" class="art">
                    <div class="illustration">
                        <Placeholder :src="current.src" :color-key="current.itemId ?? 'notebook'" :label="current.label" />
                    </div>
                </div>
                <div v-if="flight?.landed" class="landing" />
            </div>
            <p class="caption">{{ current.label }}</p>
        </div>
    </div>
</template>

<style scoped>
.arrive-layer { position: absolute; inset: 0; isolation: isolate; pointer-events: none; }
.pickup {
    position: absolute;
    left: 64px;
    bottom: 214px;
    display: flex;
    align-items: center;
}
.medallion { position: relative; width: 156px; height: 156px; flex: none; }
.dial {
    position: absolute;
    inset: 6px;
    border: 2px solid var(--ui-brass);
    border-radius: 50%;
    background:
        radial-gradient(circle, #284057 28%, transparent 64%),
        repeating-conic-gradient(from -1deg, #f8dca86e 0deg 2deg, transparent 2deg 30deg),
        radial-gradient(circle, #203045 0 62%, #492c34 73%);
    box-shadow: inset 0 0 0 5px #1c172a, inset 0 0 0 7px #d8a36178, 0 4px 18px #120f25b0;
    animation: unfold 680ms cubic-bezier(.16, 1, .3, 1) both;
}
.dial::before, .dial::after {
    content: '';
    position: absolute;
    border-radius: 50%;
}
.dial::before { inset: 15px; border: 1px dashed #e6bf8499; }
.dial::after { inset: -10px; border: 1px solid #f3cf895e; }
.spark {
    position: absolute;
    width: 19px;
    height: 19px;
    background: #fff0bf;
    clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
    animation: glint 760ms var(--delay, 0ms) ease-out both;
}
.spark:nth-child(1) { top: -8px; left: 42px; --delay: 140ms; }
.spark:nth-child(2) { top: 39px; right: -9px; --delay: 260ms; }
.spark:nth-child(3) { bottom: 2px; right: 12px; --delay: 330ms; }
.spark:nth-child(4) { bottom: 16px; left: -6px; --delay: 210ms; }
.art { position: absolute; inset: 21px; }
.illustration {
    width: 100%;
    height: 100%;
    filter: drop-shadow(0 6px 6px #0e0e1b);
    animation: reveal 560ms 90ms cubic-bezier(.2, .85, .3, 1.26) both;
}
.caption {
    box-sizing: border-box;
    max-width: 370px;
    margin: 0 0 0 -18px;
    padding: 13px 32px 13px 31px;
    border: 1px solid var(--ui-brass);
    border-left: 0;
    border-radius: 0 14px 14px 0;
    background: linear-gradient(98deg, #241a2c, #402530 54%, #281923);
    box-shadow: inset 0 0 0 4px #f4cb8616, 0 5px 14px #120f258c;
    color: var(--ui-cream);
    font: 650 34px/1.16 var(--ui-font);
    text-wrap: balance;
    animation: inscribe 540ms 180ms ease-out both;
}
.medallion { z-index: 1; }
.flying .art { animation: fly var(--flight-time) both; }
.flying .dial, .flying .caption { animation: dissolve 260ms ease-out both; }
.landing {
    position: absolute;
    width: 100px;
    height: 100px;
    left: calc(50% + var(--dx) - 50px);
    top: calc(50% + var(--dy) - 50px);
    box-sizing: border-box;
    border: 3px solid var(--ui-gold);
    border-radius: 50%;
    background: radial-gradient(circle, #fff4bc9e, transparent 60%);
    box-shadow: 0 0 22px #ffc87eaf;
    animation: seal var(--flight-time) ease-out both;
}
@keyframes unfold {
    from { opacity: 0; transform: scale(.3) rotate(-65deg); }
    to { opacity: 1; transform: scale(1) rotate(0); }
}
@keyframes reveal {
    from { opacity: 0; transform: translateY(28px) rotate(-13deg) scale(.6); }
    to { opacity: 1; transform: translateY(0) rotate(0) scale(1); }
}
@keyframes glint {
    0%, 100% { opacity: 0; transform: scale(.15) rotate(0); }
    38% { opacity: 1; transform: scale(1) rotate(35deg); }
}
@keyframes inscribe {
    from { opacity: 0; clip-path: inset(0 100% 0 0); }
    to { opacity: 1; clip-path: inset(0); }
}
@keyframes fly {
    0% { opacity: 1; transform: translate(0, 0) scale(1); animation-timing-function: ease-in; }
    34% { opacity: 1; transform: translate(var(--arc-x), var(--arc-y)) rotate(-10deg) scale(.72); animation-timing-function: ease-out; }
    68%, 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) rotate(16deg) scale(.22); }
}
@keyframes dissolve {
    to { opacity: 0; }
}
@keyframes seal {
    0%, 59% { opacity: 0; transform: scale(.35); }
    68% { opacity: 1; }
    100% { opacity: 0; transform: scale(1.3); }
}
@media (prefers-reduced-motion: reduce) {
    .dial, .illustration, .caption { animation: none; }
    .spark, .flying .pickup { visibility: hidden; }
}
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .caption { max-width: 700px; font-size: var(--mobile-text); }
    .pickup { left: var(--ui-edge); bottom: calc(66 * var(--css) + var(--home, 0px)); }
}
</style>
