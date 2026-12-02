<script setup lang="ts">
import { computed, ref } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import { DISTRICT_ORDER, type LevelId } from '../game/data/types';
import { districtAccess } from '../game/map/cityAccess';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';

/** Карта Полночья (`docs/WORLD_MAP.md` §1): открытые районы — переход сразу, закрытые — с замком и причиной. */
const t = (k: string) => getGameData()!.texts.t(k);
const access = computed(() => districtAccess(gameState));
const reason = ref<string | null>(null);
/** Положение кнопок на схеме (в % панели), как на схеме WORLD_MAP. */
const POS: Record<LevelId, { x: number; y: number }> = {
    HOME: { x: 8, y: 55 }, CHAPEL: { x: 42, y: 75 }, SQUARE: { x: 42, y: 50 }, FAIR: { x: 76, y: 50 },
    FACTORY: { x: 25, y: 85 }, STATION: { x: 64, y: 85 }, FOREST: { x: 42, y: 25 }, CAVE: { x: 42, y: 5 },
};
function pick (d: LevelId) {
    const a = access.value[d];
    if (!a.open) { reason.value = a.lockKey ? t(a.lockKey) : null; return; }
    uiState.mapOpen = false;
    reason.value = null;
    if (d !== gameState.levelId) bus.emit('map:travel', { level: d });
}
function close () { uiState.mapOpen = false; reason.value = null; }
</script>

<template>
    <div class="map-layer" data-test="city-map" @click.self="close">
        <div class="map">
            <h2>{{ t('map.title') }}</h2>
            <button class="close" data-test="map-close" @click="close">✕</button>
            <button v-for="d in DISTRICT_ORDER" :key="d" class="district" :class="{ locked: !access[d].open, here: d === gameState.levelId }"
                :style="{ left: `${POS[d].x}%`, top: `${POS[d].y}%` }" :data-test="`map-${d}`" @click="pick(d)">
                <span v-if="!access[d].open">🔒 </span>{{ t(`map.${d}`) }}<small v-if="d === gameState.levelId"> · {{ t('map.here') }}</small>
            </button>
            <p v-if="reason" class="reason" data-test="map-reason">{{ reason }}</p>
        </div>
    </div>
</template>

<style scoped>
.map-layer { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(10, 12, 40, .6); pointer-events: auto; }
.map { position: relative; width: 1500px; height: 900px; box-sizing: border-box; background: linear-gradient(110deg, #f8eaca, #efd6a6); box-shadow: inset 0 0 0 5px #bf9254, 0 12px 40px #1c102078; border: 8px solid #63383a; border-radius: 16px; font-family: Georgia, serif; color: #3e2723; }
h2 { position: absolute; left: 40px; top: 16px; margin: 0; font-size: 48px; }
.close { position: absolute; right: 24px; top: 16px; width: 88px; height: 88px; font-size: 40px; border-radius: 14px; border: 4px solid #6b4a2b; background: #fff5dc; cursor: pointer; }
.district { position: absolute; transform: translate(-50%, 0); min-width: 240px; min-height: 88px; padding: 8px 20px; font: 32px Georgia, serif; border-radius: 16px; border: 4px solid #6b4a2b; background: #e6ba71; cursor: pointer; }
.district.locked { background: #c9c1b0; color: #6d645a; }
.district.here { box-shadow: 0 0 0 4px #9b413f; }
.reason { position: absolute; left: 40px; right: 40px; bottom: 16px; margin: 0; font-size: 34px; font-style: italic; text-align: center; }
</style>
