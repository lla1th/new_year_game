<script setup lang="ts">
import { ref } from 'vue';
import { ALL_CLUE_IDS, ALL_ITEM_IDS, DISTRICT_ORDER, FLAG_IDS, type ClueId, type FlagId, type ItemId, type LevelId, type PartId } from '../game/data/types';
import { debugGiveClue, debugGivePart, debugGiveItem, debugGotoLevel, debugLockAchievements, debugPrepareStage, debugSetFlag, debugUnlockAchievement } from '../game/debug';
import { ACHIEVEMENT_IDS } from '../game/achievements/achievements';
import { DEBUG_STAGES, type DebugStage } from '../game/debugStages';

const emit = defineEmits<{ jump: [stage: DebugStage] }>();

// Developer tool: English labels on purpose (not player-visible in normal mode).
const LEVEL_IDS = DISTRICT_ORDER;
const PARTS: PartId[] = ['PART_SPRING', 'PART_GEAR', 'PART_HANDS'];
const open = ref(false);
const grid = ref(false);
const level = ref<LevelId>('HOME');
const item = ref<ItemId>(ALL_ITEM_IDS[0]);
const flag = ref<FlagId>(FLAG_IDS[0]);
const part = ref<PartId>(PARTS[0]);
const clue = ref<ClueId>(ALL_CLUE_IDS[0]);
const ach = ref<string>('ALL');
const stageId = ref<string>(DEBUG_STAGES[0].id);

/** Этап: состояние собирается заново (прежний прогресс заменяется), App запускает уровень. */
function jump (id: string): void {
    emit('jump', debugPrepareStage(id));
}
function step (delta: number): void {
    const i = DEBUG_STAGES.findIndex(s => s.id === stageId.value) + delta;
    if (i < 0 || i >= DEBUG_STAGES.length) return;
    stageId.value = DEBUG_STAGES[i].id;
    jump(stageId.value);
}
</script>

<template>
    <!-- Сетка интерфейса: поля 48, 12 колонок, промежуток 24 (docs/UI_UX.md). -->
    <div v-if="grid" class="ui-grid" data-test="ui-grid" aria-hidden="true"><i v-for="n in 12" :key="n" /></div>
    <div class="debug" data-test="debug-panel">
        <button class="toggle" @click="open = !open">DEBUG</button>
        <button class="toggle" data-test="dbg-grid" :aria-pressed="grid" @click="grid = !grid">СЕТКА</button>
        <div v-if="open" class="body">
            <div class="stage-row"><select v-model="stageId" data-test="dbg-stage"><option v-for="(s, i) in DEBUG_STAGES" :key="s.id" :value="s.id">{{ i + 1 }}. {{ s.label }}</option></select>
                <button data-test="dbg-stage-go" @click="jump(stageId)">этап</button>
                <button data-test="dbg-stage-prev" title="предыдущий этап" @click="step(-1)">◀</button>
                <button data-test="dbg-stage-next" title="следующий этап" @click="step(1)">▶</button></div>
            <div><select v-model="level" data-test="dbg-level"><option v-for="l in LEVEL_IDS" :key="l">{{ l }}</option></select>
                <button data-test="dbg-goto" @click="debugGotoLevel(level)">go</button></div>
            <div><select v-model="item" data-test="dbg-item"><option v-for="i in ALL_ITEM_IDS" :key="i">{{ i }}</option></select>
                <button data-test="dbg-give" @click="debugGiveItem(item)">give</button></div>
            <div><select v-model="flag" data-test="dbg-flag"><option v-for="f in FLAG_IDS" :key="f">{{ f }}</option></select>
                <button data-test="dbg-set" @click="debugSetFlag(flag)">set</button></div>
            <div><select v-model="clue" data-test="dbg-clue"><option v-for="c in ALL_CLUE_IDS" :key="c">{{ c }}</option></select>
                <button data-test="dbg-clue-give" @click="debugGiveClue(clue)">clue</button></div>
            <div><select v-model="part"><option v-for="p in PARTS" :key="p">{{ p }}</option></select>
                <button @click="debugGivePart(part)">part</button></div>
            <div><select v-model="ach" data-test="dbg-ach"><option>ALL</option><option v-for="a in ACHIEVEMENT_IDS" :key="a">{{ a }}</option></select>
                <button data-test="dbg-ach-unlock" @click="debugUnlockAchievement(ach)">unlock</button>
                <button data-test="dbg-ach-lock" @click="debugLockAchievements()">lock all</button></div>
        </div>
    </div>
</template>

<style scoped>
.ui-grid { position: absolute; z-index: 19; inset: 0; display: grid; grid-template-columns: repeat(12, 1fr); gap: 24px; padding: 0 48px; outline: 2px solid #5fd0ff; outline-offset: -48px; pointer-events: none; }
.ui-grid i { background: #5fd0ff2e; }
.debug { position: absolute; left: 24px; top: 120px; pointer-events: auto; font: 22px monospace; color: #fff; z-index: 20; }
.toggle { font: 20px monospace; background: #a00; color: #fff; border: 0; padding: 6px 12px; cursor: var(--cursor-action); }
select[data-test=dbg-stage] { max-width: 520px; }
.body { margin-top: 8px; padding: 12px; background: rgba(0, 0, 0, .8); display: flex; flex-direction: column; gap: 8px; }
select, .body button { font: 20px monospace; }
</style>
