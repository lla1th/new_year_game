<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { INVENTORY_SIZE, type ItemId } from '../game/data/types';
import { gameState } from '../state/gameState';
import { currentLevelScene } from '../game/controller';
import { clientToGame, touchDragLift } from './coords';
import { canvasRect, stageRect } from './stage';
import { uiState } from './uiState';
import Placeholder from './Placeholder.vue';
import { LONG_PRESS_MS, classifyPress } from './input/press';

const emit = defineEmits<{ inspect: [itemId: ItemId] }>();

const data = getGameData()!;
const slots = computed(() => {
    const items = [...new Set(gameState.inventory)];
    return Array.from({ length: INVENTORY_SIZE }, (_, i) => items[i] ?? null);
});
const bulbCount = computed(() => gameState.itemCount('ITEM_BULB'));
const disabled = computed(() => uiState.dialogActive || uiState.paused);
const icon = (id: ItemId) => `${import.meta.env.BASE_URL}assets/${data.items[id]?.icon ?? ''}`;
const tray = ref<HTMLElement | null>(null);
const coversCompanion = ref(false);

/** Телефон: инвентарь открывается кнопкой-сумкой и закрывается, когда Ксюша пошла. */
const open = ref(false);
const itemCount = computed(() => slots.value.filter(Boolean).length);
// Головоломка ждёт предметы — ячейки нужны сразу.
watch(() => uiState.puzzleOpen && uiState.puzzleTakesItems, on => { open.value = on; });
let wasWalking = false;
function closeOnWalk () {
    const walking = currentLevelScene()?.isWalking === true;
    // Закрывает начало ходьбы: открытый на ходу инвентарь остаётся. Предмет в руке — ждём, пока его отпустят.
    if (walking && !wasWalking && drag.itemId) return;
    if (walking && !wasWalking) open.value = false;
    wasWalking = walking;
}

function updateTrayOpacity () {
    const scene = currentLevelScene();
    const canvas = canvasRect();
    const bar = tray.value?.getBoundingClientRect();
    const camera = scene?.cameras.main;
    if (stageRect.rails || stageRect.bag || !scene || !camera || !canvas?.width || !bar?.width || uiState.puzzleOpen) {
        coversCompanion.value = false;
        return;
    }

    const corner = (x: number, y: number) => {
        const point = clientToGame(x, y, canvas);
        return camera.getWorldPoint(point.x, point.y);
    };
    const topLeft = corner(bar.left, bar.top);
    const bottomRight = corner(bar.right, bar.bottom);
    coversCompanion.value = [scene.ksyusha, scene.spitz].some(sprite => {
        if (!sprite?.active || !sprite.visible || sprite.alpha === 0) return false;
        const bounds = sprite.getBounds();
        return bounds.left < bottomRight.x && bounds.right > topLeft.x
            && bounds.top < bottomRight.y && bounds.bottom > topLeft.y;
    });
}

const drag = reactive({
    itemId: null as ItemId | null,
    slot: -1,
    pointerId: -1,
    startX: 0,
    startY: 0,
    dragging: false,
    lift: 0,
    gx: 0,
    gy: 0,
});
let pressTimer: ReturnType<typeof setTimeout> | null = null;

function clearPress () {
    if (pressTimer) clearTimeout(pressTimer);
    pressTimer = null;
}

function toGame (e: PointerEvent) {
    const r = canvasRect();
    return r ? clientToGame(e.clientX, e.clientY, r) : { x: 0, y: 0 };
}

function onDown (e: PointerEvent, i: number) {
    const id = slots.value[i];
    if (!id || disabled.value || e.button === 2 || drag.itemId) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    Object.assign(drag, { itemId: id, slot: i, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, dragging: false,
        lift: e.pointerType === 'touch' ? touchDragLift(canvasRect()?.height ?? stageRect.height) : 0 });
    const g = toGame(e);
    drag.gx = g.x;
    drag.gy = g.y;
    clearPress();
    pressTimer = setTimeout(() => {
        pressTimer = null;
        if (drag.itemId && !drag.dragging) {
            const it = drag.itemId;
            reset();
            emit('inspect', it);
        }
    }, LONG_PRESS_MS);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
}

function onMove (e: PointerEvent) {
    if (e.pointerId !== drag.pointerId || !drag.itemId) return;
    if (!drag.dragging && classifyPress(0, Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY)) === 'drag') {
        drag.dragging = true;
        bus.emit('item:dragging', { on: true });
        clearPress();
    }
    const g = toGame(e);
    drag.gx = g.x;
    drag.gy = g.y;
    if (drag.dragging) hoverAt(e);
}

/** Сцена подсвечивает предмет под иконкой (и пишет его имя): видно, куда ляжет предмет — и мышью, и пальцем. */
let hovering = false;
function hoverAt (e: PointerEvent) {
    const r = canvasRect();
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const inside = !!r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
        && !!target?.closest('#game-container canvas');
    if (!inside) {
        if (hovering) bus.emit('item:hover', null);
        hovering = false;
        return;
    }
    hovering = true;
    bus.emit('item:hover', { x: drag.gx, y: drag.gy - drag.lift });
}

function onUp (e: PointerEvent) {
    if (e.pointerId !== drag.pointerId) return;
    const id = drag.itemId;
    const wasDragging = drag.dragging;
    const lift = drag.lift;
    const from = drag.slot;
    reset();
    if (!id || !wasDragging) return;
    // Over another slot → combine; over the canvas → drop on the scene; otherwise it just returns to its slot.
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]') as HTMLElement | null;
    if (el) {
        const other = slots.value[Number(el.dataset.slot)];
        if (other && Number(el.dataset.slot) !== from) bus.emit('item:combine', { a: id, b: other });
        return;
    }
    const r = canvasRect();
    if (!r || !document.elementFromPoint(e.clientX, e.clientY)?.closest('#game-container canvas')
        || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    const g = clientToGame(e.clientX, e.clientY, r);
    bus.emit('item:drop', { itemId: id, x: g.x, y: g.y - lift });
}

function onCancel (e: PointerEvent) {
    if (e.pointerId === drag.pointerId) reset();
}

function reset () {
    if (hovering) bus.emit('item:hover', null);
    hovering = false;
    if (drag.dragging) bus.emit('item:dragging', { on: false });
    clearPress();
    drag.itemId = null;
    drag.slot = -1;
    drag.pointerId = -1;
    drag.dragging = false;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
}

function onContext (i: number) {
    const id = slots.value[i];
    if (id && !disabled.value) emit('inspect', id);
}

let trayTimer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
    updateTrayOpacity();
    trayTimer = setInterval(() => { updateTrayOpacity(); closeOnWalk(); }, 80);
});
onUnmounted(() => {
    clearInterval(trayTimer);
    reset();
});
</script>

<template>
    <button
        v-if="stageRect.bag" type="button" class="bag brass-button round" data-test="bag" :aria-label="data.texts.t('ui.inventory')"
        :aria-expanded="open" :disabled="disabled" @click="open = !open"
    >
        <svg viewBox="0 0 32 32" aria-hidden="true">
            <path class="handle" d="M10 12V9a6 6 0 0 1 12 0v3" /><path class="handle brass" d="M10 12V9a6 6 0 0 1 12 0v3" />
            <path class="leather" d="M5 12h22l1.5 14a3 3 0 0 1-3 3h-19a3 3 0 0 1-3-3z" /><path class="flap" d="M5 12h22l.6 6q-11.6 7-23.2 0z" />
            <circle cx="16" cy="21" r="2.6" />
        </svg>
        <span v-if="itemCount" class="total" data-test="bag-count">{{ itemCount }}</span>
    </button>
    <div v-show="!stageRect.bag || open" ref="tray" class="inventory" :class="{ disabled, rails: stageRect.rails, 'compact-rails': stageRect.compactRails, phone: stageRect.bag, 'over-companion': coversCompanion }" data-test="inventory">
        <div
            v-for="(id, i) in slots" :key="i" class="slot" :data-slot="i" :data-item="id ?? ''"
            :title="id ? data.texts.t(data.items[id].nameKey) : undefined"
            :class="{ lifted: drag.dragging && drag.slot === i }"
            @pointerdown="onDown($event, i)" @contextmenu.prevent="onContext(i)"
        >
            <Placeholder v-if="id" :src="icon(id)" :color-key="id" :label="data.texts.t(data.items[id].nameKey)" />
            <span v-if="id === 'ITEM_BULB'" class="item-count">{{ bulbCount }}/3</span>
        </div>
    </div>
    <div
        v-if="drag.dragging && drag.itemId" class="ghost"
        :style="{ left: `${drag.gx + stageRect.offsetX}px`, top: `${drag.gy + stageRect.offsetY - drag.lift}px` }"
    >
        <Placeholder :src="icon(drag.itemId)" :color-key="drag.itemId" :label="data.texts.t(data.items[drag.itemId].nameKey)" />
    </div>
</template>

<style scoped>
/* The illustrated border leaves 6–94% of the width available for the slots. */
.inventory { --slot: max(104px, var(--min-touch, 0px)); --slot-gap: 16px; --tray-art: url('/assets/img/ui/ui_inventory_bar.png'); position: absolute; left: 50%; bottom: max(var(--ui-space-24), var(--home, 0px)); transform: translateX(-50%); width: calc(6 * var(--slot) + 5 * var(--slot-gap) + 196px); height: calc(var(--slot) + 44px); display: flex; align-items: center; justify-content: center; gap: var(--slot-gap); pointer-events: none; transition: opacity .2s; }
.inventory::before { content: ''; position: absolute; inset: 0; background: var(--tray-art) center / 100% 100% no-repeat; filter: drop-shadow(0 6px 9px #1a0c1a70); transition: opacity .2s; }
.inventory.disabled { opacity: .55; }
/* Широкий телефон: столбик в левом поле, сцена свободна (stage.ts `railsFit`); рамка — та же, повёрнутая. */
.inventory.rails { --slot-gap: 12px; --tray-art: url('/assets/img/ui/ui_inventory_bar_vertical.png'); left: calc((var(--ox) - var(--slot) - 40px) / 2); top: auto; bottom: var(--ui-bottom); transform: none; flex-direction: column; width: calc(var(--slot) + 40px); height: auto; padding: 52px 0; box-sizing: border-box; }
.inventory.compact-rails { --tray-width: calc(2 * var(--slot) + 52px); display: grid; grid-template-columns: repeat(2, var(--slot)); width: var(--tray-width); left: calc((var(--ox) - var(--tray-width)) / 2); padding: 20px; }
.inventory.compact-rails::before { background: var(--ui-panel-fill); border: 2px solid var(--ui-brass); border-radius: 17px; }
/* iPhone: полоска выезжает из сумки вправо. */
.inventory.phone { --slot-gap: calc(6 * var(--css)); left: calc(62 * var(--css)); bottom: max(calc(4 * var(--css)), var(--home, 0px)); transform: none; justify-content: flex-start; width: calc(6 * var(--slot) + 5 * var(--slot-gap) + 40 * var(--css)); height: calc(var(--slot) + 16 * var(--css)); padding-inline: calc(20 * var(--css)); box-sizing: border-box; animation: slide-out .16s ease-out; }
.inventory.phone::before { border: 1px solid transparent; border-image: url('/assets/img/ui/ui_window_frame.webp') 96 fill / calc(20 * var(--css)) stretch; background: none; }
@keyframes slide-out { from { opacity: 0; transform: translateX(-40px); } }
.bag { --button-size: calc(52 * var(--css)); position: absolute; left: calc(2 * var(--css)); bottom: max(calc(8 * var(--css)), calc(var(--home, 0px) + 4 * var(--css))); pointer-events: auto; }
.bag svg { width: 62%; height: 62%; stroke: #3e1d12; stroke-width: 2; stroke-linejoin: round; }
.bag .handle { fill: none; stroke-width: 5; }
.bag .handle.brass { stroke: #e0ad5c; stroke-width: 2.4; }
.bag .leather { fill: #b5803c; }
.bag .flap { fill: #e0ad5c; }
.bag circle { fill: #8c3a4b; stroke-width: 1.5; }
.total { position: absolute; top: calc(-3 * var(--css)); right: calc(-3 * var(--css)); min-width: calc(20 * var(--css)); height: calc(20 * var(--css)); box-sizing: border-box; border: var(--line) solid #3e1d12; border-radius: calc(10 * var(--css)); background: #ffe2a6; color: var(--ui-ink); font-size: calc(13 * var(--css)); font-weight: 750; line-height: calc(16 * var(--css)); text-align: center; }
@media (prefers-reduced-motion: reduce) { .inventory.phone { animation: none; } }
.slot { position: relative; flex: none; width: var(--slot); height: var(--slot); box-sizing: border-box; border: 2px solid #8a6238; border-radius: 12px; background: radial-gradient(circle at 50% 40%, #38101c, #22070f); box-shadow: inset 0 4px 10px #000000a0, 0 1px #ffffff24; padding: 6px; touch-action: none; pointer-events: auto; }
.slot[data-item]:not([data-item='']) { cursor: var(--cursor-grab); border-color: #d9a95c; background: radial-gradient(circle at 50% 40%, #7a3445, #22070f); }
.slot[data-item]:not([data-item='']):hover { border-color: #efc880; }
.inventory.over-companion:not(:hover)::before { opacity: .18; }
.inventory.over-companion:not(:hover) .slot { background: transparent; box-shadow: none; border-color: #e6b57038; }
.inventory.disabled .slot { pointer-events: none; }
.item-count { position: absolute; right: 4px; bottom: 4px; padding: 2px 7px; border: 1px solid var(--ui-gold); border-radius: 6px; background: var(--ui-panel); color: var(--ui-cream); font-size: 28px; font-weight: bold; line-height: 1.1; pointer-events: none; }
.slot.lifted { opacity: .35; }
.ghost { position: absolute; width: max(120px, var(--min-touch)); height: max(120px, var(--min-touch)); transform: translate(-50%, -50%); pointer-events: none; opacity: .9; z-index: 10; }
</style>
