<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { notebookView } from '../game/notebook/view';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';

/** Блокнот проекта «Полночь»: цели, улики (7 ячеек, ненайденные — «?»), записки «М.». */
const t = (k: string) => getGameData()!.texts.t(k);
type Tab = 'goals' | 'clues' | 'notes';
const tab = ref<Tab>('goals');
const view = computed(() => notebookView(gameState));
// Обучение: при самом первом открытии подписываем вкладки «Цели» и «Улики», дальше — без подписей.
const tutorial = ref(!gameState.hasFlag('NOTEBOOK_TUTORIAL_SEEN'));
onMounted(() => { if (tutorial.value) gameState.setFlag('NOTEBOOK_TUTORIAL_SEEN'); });
function close () { uiState.notebookOpen = false; }
</script>

<template>
    <div class="nb-layer" data-test="notebook" @click.self="close">
        <div class="book">
            <h2>{{ t('notebook.title') }}</h2>
            <div class="tabs">
                <button v-for="k in (['goals', 'clues', 'notes'] as Tab[])" :key="k" :class="{ on: tab === k }" :data-test="`nb-tab-${k}`" @click="tab = k">{{ t(`notebook.tab.${k}`) }}</button>
                <button class="close" data-test="nb-close" @click="close">✕</button>
            </div>
            <p v-if="tutorial && (tab === 'goals' || tab === 'clues')" class="tutorial" data-test="nb-tutorial">{{ t(`ui.notebook.tutorial.${tab}`) }}</p>
            <ul v-if="tab === 'goals'" class="goals">
                <li v-for="g in view.goals" :key="g.key" :class="{ done: g.done }">{{ t(g.key) }}</li>
            </ul>
            <div v-else-if="tab === 'clues'" class="clues">
                <div v-for="(c, i) in view.clues" :key="i" class="clue" :data-test="`nb-clue-${i}`">
                    <template v-if="c.id"><b>{{ t(`clue.${c.id}.title`) }}</b><p>{{ t(`clue.${c.id}.text`) }}</p></template>
                    <span v-else class="unknown">{{ t('notebook.clue.unknown') }}</span>
                </div>
                <template v-if="view.express.length">
                    <h3 class="express-title">{{ t('notebook.express.title') }}</h3>
                    <div v-for="c in view.express" :key="c" class="clue express" :data-test="`nb-express-${c}`">
                        <b>{{ t(`clue.${c}.title`) }}</b><p>{{ t(`clue.${c}.text`) }}</p>
                    </div>
                </template>
            </div>
            <div v-else class="notes">
                <p v-if="!view.notes.length">{{ t('notebook.empty.notes') }}</p>
                <p v-for="n in view.notes" :key="n" class="note">«{{ t(`note.${n}`) }}» — М.</p>
            </div>
        </div>
    </div>
</template>

<style scoped>
.nb-layer { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(10, 12, 40, .55); pointer-events: auto; }
.book { width: 1500px; height: 880px; box-sizing: border-box; padding: 40px 56px; background: linear-gradient(110deg, #f8eaca, #efd6a6); box-shadow: inset 0 0 0 5px #bf9254, 0 12px 40px #1c102078; border-radius: 16px; border: 8px solid #63383a; color: #3e2723; overflow: auto; font-family: Georgia, serif; }
h2 { font-size: 48px; margin: 0 0 16px; }
.tutorial { font-size: 32px; font-style: italic; color: #8a5a00; margin: 0 0 16px; }
.tabs { display: flex; gap: 16px; margin-bottom: 24px; }
.tabs button { min-width: 180px; height: 88px; font: 34px Georgia, serif; border-radius: 14px; border: 4px solid #6b4a2b; background: #fff5dc; cursor: pointer; }
.tabs button.on { background: #e6ba71; }
.tabs .close { margin-left: auto; min-width: 88px; }
.goals { font-size: 36px; line-height: 1.6; }
.goals .done { text-decoration: line-through; opacity: .6; }
.clues { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.clue { min-height: 220px; padding: 16px; background: #fff5dc; border: 3px dashed #b08d57; border-radius: 10px; font-size: 28px; }
.clue p { margin: 8px 0 0; font-size: 28px; }
.express-title { grid-column: 1 / -1; margin: 12px 0 0; font-size: 36px; }
.unknown { display: flex; height: 100%; align-items: center; justify-content: center; font-size: 96px; opacity: .4; }
.notes { font-size: 36px; }
.note { font-style: italic; }
</style>
