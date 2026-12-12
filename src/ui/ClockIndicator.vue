<script setup lang="ts">
import { computed, onUnmounted, reactive } from 'vue';
import { bus } from '../events';
import { gameState } from '../state/gameState';
import type { PartId } from '../game/data/types';
import { clientToGame } from './coords';
import { canvasRect, stageRect } from './stage';

const SOCKETS: PartId[] = ['PART_SPRING', 'PART_GEAR', 'PART_HANDS'];
const icon = (part: PartId) => `${import.meta.env.BASE_URL}assets/img/items/${part}.png`;
const filled = computed(() => SOCKETS.map(p => gameState.parts.includes(p)));
const count = computed(() => filled.value.filter(Boolean).length);

// L08: parts are dragged from here onto the Clock (UI_UX §2).
const drag = reactive({ part: null as PartId | null, pointerId: -1, gx: 0, gy: 0, moved: false, sx: 0, sy: 0 });

function toGame (e: PointerEvent) {
    const r = canvasRect();
    return r ? clientToGame(e.clientX, e.clientY, r) : { x: 0, y: 0 };
}

function onDown (e: PointerEvent, part: PartId) {
    if (!gameState.parts.includes(part)) return;
    e.preventDefault();
    const g = toGame(e);
    Object.assign(drag, { part, pointerId: e.pointerId, gx: g.x, gy: g.y, moved: false, sx: e.clientX, sy: e.clientY });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', reset);
}

function onMove (e: PointerEvent) {
    if (e.pointerId !== drag.pointerId) return;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
    const g = toGame(e);
    drag.gx = g.x;
    drag.gy = g.y;
}

function onUp (e: PointerEvent) {
    if (e.pointerId !== drag.pointerId) return;
    const part = drag.part;
    const moved = drag.moved;
    reset();
    const r = canvasRect();
    if (!part || !moved || !r || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    const g = clientToGame(e.clientX, e.clientY, r);
    bus.emit('part:drop', { partId: part, x: g.x, y: g.y });   // a wrong place: the part simply stays in the indicator
}

function reset () {
    drag.part = null;
    drag.pointerId = -1;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', reset);
}
onUnmounted(reset);
</script>

<template>
    <div class="clock hud-tray" :class="{ rails: stageRect.rails }" data-test="clock">
        <div
            v-for="(f, i) in filled" :key="SOCKETS[i]" class="socket" :class="{ filled: f, dragging: drag.part === SOCKETS[i] }"
            :data-part="SOCKETS[i]" @pointerdown="onDown($event, SOCKETS[i])"
        >
            <img v-if="f" :src="icon(SOCKETS[i])" alt="" />
        </div>
        <div class="count">{{ count }}/3</div>
    </div>
    <div v-if="drag.part && drag.moved" class="ghost" :style="{ left: `${drag.gx + stageRect.offsetX - 40}px`, top: `${drag.gy + stageRect.offsetY - 40}px` }"><img :src="icon(drag.part)" alt="" /></div>
</template>

<style scoped>
.clock { left: var(--ui-edge); padding-inline-end: var(--ui-space-20); }
.socket { width: max(62px, var(--min-touch, 0px)); height: max(62px, var(--min-touch, 0px)); box-sizing: border-box; border-radius: 50%; border: 2px solid #a47746; background: radial-gradient(circle, #4a2530, #24121b); box-shadow: inset 0 2px 6px #160e1b; display: grid; place-items: center; touch-action: none; }
.socket.filled { border-color: #efc880; cursor: var(--cursor-grab); }
.socket.dragging { opacity: .35; cursor: var(--cursor-grabbing); }
/* Широкий телефон: компактно внизу правого поля, под кнопками; детали отсюда не тащат (во время головоломок индикатор скрыт). */
.clock.rails { left: auto; top: auto; right: calc((var(--ox) - 2 * var(--ui-space-12) - 3 * 52px - 2 * 4px) / 2); bottom: var(--ui-edge); gap: 4px; padding: var(--ui-space-12); }
.clock.rails .socket { width: 52px; height: 52px; border-width: 1px; }
.clock.rails .count { display: none; }
.count { color: var(--ui-cream); font-size: 30px; font-weight: bold; font-variant-numeric: tabular-nums; margin-left: 6px; }
.socket img { width: 85%; height: 85%; object-fit: contain; pointer-events: none; }
.ghost { position: absolute; width: 80px; height: 80px; pointer-events: none; z-index: 10; filter: drop-shadow(0 3px 4px #190e1c); }
.ghost img { width: 100%; height: 100%; object-fit: contain; }
</style>
