<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { SHADOW_FLAGS, shadowCount } from '../game/systems/shadowSightings';
import { notebookView } from '../game/notebook/view';
import type { ClueId } from '../game/data/types';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';
import DiaryPage from './DiaryPage.vue';
import ComicAlbum from './ComicAlbum.vue';
import { album } from '../game/achievements/album';

const t = (k: string) => getGameData()!.texts.t(k);
type Tab = 'diary' | 'clues' | 'murder' | 'album';
const clueArt: Partial<Record<ClueId, string>> = {
    CLUE_SVETA: `${import.meta.env.BASE_URL}assets/img/items/clue_tinsel.png`,
    CLUE_STAR_HAIR: `${import.meta.env.BASE_URL}assets/img/items/clue_star_hair.png`,
    CLUE_CAGE_TINSEL: `${import.meta.env.BASE_URL}assets/img/items/clue_tinsel.png`,
    CLUE_GAP_FUR: `${import.meta.env.BASE_URL}assets/img/items/clue_fur.png`,
};
const clueText = (id: ClueId) => t(id === 'CLUE_STAR_HAIR' && gameState.hasFlag('EXPRESS_SOLVED')
    ? 'clue.CLUE_STAR_HAIR.solved'
    : `clue.${id}.text`);
const tab = ref<Tab>('diary');
const sightings = computed(() => shadowCount(gameState));
const book = ref<HTMLElement | null>(null);
const view = computed(() => notebookView(gameState));
// «Убийство?» есть только пока идёт расследование в экспрессе.
const tabs = computed<Tab[]>(() => ['diary', 'clues', ...(view.value.murderOpen ? ['murder' as const] : []), 'album']);
const page = ref(Math.max(0, view.value.diary.length - 1));
const entry = computed(() => view.value.diary[page.value]);
const flipping = ref<{ to: number; direction: -1 | 1 } | null>(null);
const destination = computed(() => flipping.value ? view.value.diary[flipping.value.to] : entry.value);

function finishTurn () {
    if (!flipping.value) return;
    page.value = flipping.value.to;
    flipping.value = null;
}

function selectTab (next: Tab) {
    finishTurn();
    tab.value = next;
}

function turn (direction: -1 | 1) {
    const to = page.value + direction;
    if (tab.value !== 'diary' || flipping.value || to < 0 || to >= view.value.diary.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        page.value = to;
        return;
    }
    flipping.value = { to, direction };
}
// Обучение: при самом первом открытии подписываем вкладку «Улики», дальше — без подписи.
const tutorial = ref(!gameState.hasFlag('NOTEBOOK_TUTORIAL_SEEN'));
onMounted(() => {
    book.value?.focus();
    if (tutorial.value) gameState.setFlag('NOTEBOOK_TUTORIAL_SEEN');
});
function close () { uiState.notebookOpen = false; }
</script>

<template>
    <div class="ui-scrim" data-test="notebook" @click.self="close">
        <section ref="book" class="book" role="dialog" tabindex="-1" :aria-label="t('notebook.title')" @keydown.left.prevent="turn(-1)" @keydown.right.prevent="turn(1)">
            <div class="tabs">
                <button v-for="k in tabs" :key="k" :class="{ on: tab === k, fresh: k === 'album' && album.fresh.length }" :aria-pressed="tab === k" :data-test="`nb-tab-${k}`" @click="selectTab(k)">{{ t(`notebook.tab.${k}`) }}</button>
                <button class="close-button brass-button secondary" :aria-label="t('notebook.diary.close')" data-test="nb-close" @click="close">×</button>
            </div>
            <div v-if="tab === 'diary'" class="diary" :class="{ turning: flipping }">
                <div class="spread">
                    <DiaryPage side="journal" :entry="flipping?.direction === -1 ? destination : entry" />
                    <DiaryPage side="illustrated" :entry="flipping?.direction === 1 ? destination : entry" />
                    <div v-if="flipping" class="turning-leaf" :class="flipping.direction === 1 ? 'forward' : 'backward'"
                        data-test="diary-turn" aria-hidden="true" @animationend.self="finishTurn" @animationcancel.self="finishTurn">
                        <DiaryPage class="leaf-face" :side="flipping.direction === 1 ? 'illustrated' : 'journal'" :entry="entry" />
                        <DiaryPage class="leaf-face leaf-back" :side="flipping.direction === 1 ? 'journal' : 'illustrated'" :entry="destination" />
                    </div>
                </div>
                <nav v-if="view.diary.length" class="pages" :aria-label="t('notebook.tab.diary')">
                    <button class="brass-button" :disabled="page === 0" data-test="diary-prev" @click="turn(-1)">← {{ t('notebook.diary.prev') }}</button>
                    <span data-test="diary-page" aria-live="polite">{{ page + 1 }} / {{ view.diary.length }}</span>
                    <button class="brass-button" :disabled="page >= view.diary.length - 1" data-test="diary-next" @click="turn(1)">{{ t('notebook.diary.next') }} →</button>
                </nav>
            </div>
            <div v-else class="index-page">
                <p v-if="tutorial && tab === 'clues'" class="tutorial" data-test="nb-tutorial">{{ t(`ui.notebook.tutorial.${tab}`) }}</p>
                <div v-if="tab === 'clues'" class="clues">
                    <p v-if="sightings" class="shadow-count" data-test="shadow-count">{{ t('shadow.count') }} {{ sightings }} / {{ SHADOW_FLAGS.length }}</p>
                    <div v-for="(c, i) in view.clues" :key="i" class="clue" :data-test="`nb-clue-${i}`">
                        <template v-if="c.id">
                            <img v-if="clueArt[c.id]" class="clue-art" :src="clueArt[c.id]" alt="" />
                            <b>{{ t(`clue.${c.id}.title`) }}</b>
                            <p>{{ clueText(c.id) }}</p>
                        </template>
                        <span v-else class="unknown">{{ t('notebook.clue.unknown') }}</span>
                    </div>
                </div>
                <div v-else-if="tab === 'murder'" class="clues">
                    <h3 class="express-title">{{ t('notebook.express.title') }}</h3>
                    <p v-if="!view.express.length" class="express-empty">{{ t('notebook.empty.murder') }}</p>
                    <div v-for="c in view.express" :key="c" class="clue express" :data-test="`nb-express-${c}`">
                        <b>{{ t(`clue.${c}.title`) }}</b><p>{{ t(`clue.${c}.text`) }}</p>
                    </div>
                </div>
                <ComicAlbum v-else-if="tab === 'album'" />
            </div>
        </section>
    </div>
</template>

<style scoped>
.book { width: 1500px; height: 904px; max-height: 100%; box-sizing: border-box; display: flex; flex-direction: column; background: var(--ui-panel-fill); border: 3px solid var(--ui-brass); border-radius: 20px; box-shadow: 0 30px 70px #1c1020b0, inset 0 0 0 7px #3a2229; color: var(--ui-ink); }
.tabs { display: flex; align-items: stretch; gap: var(--ui-space-12); padding: var(--ui-space-20) var(--ui-space-32) 0; flex: none; }
.tabs button:not(.close-button) { min-width: max(138px, var(--min-touch)); min-height: max(56px, var(--min-touch)); padding: 0 18px; font-size: max(29px, calc(var(--min-touch) / 4)); border-radius: 12px 12px 0 0; border: 2px solid #c79973; background: #d7b893; color: var(--ui-ink); }
.tabs button:not(.close-button):hover { background: #edd4ae; }
.tabs button:not(.close-button).on { background: var(--ui-paper); color: var(--ui-wine-ink); border-bottom-color: var(--ui-paper); }
.tabs button.fresh { position: relative; }
.tabs button.fresh::after { content: ''; position: absolute; top: -7px; right: -7px; width: 22px; height: 22px; border-radius: 50%; background: #d8434f; border: 3px solid var(--ui-paper); }
.tabs .close-button { margin: 0 0 var(--ui-space-12) auto; }
.diary, .index-page { flex: 1; min-height: 0; margin: 0 var(--ui-space-20) var(--ui-space-32); border-radius: 7px; background: var(--ui-paper); box-shadow: 0 5px #b38b6c, 0 9px #dbc09a, 0 13px #8f634e; }
.diary { display: flex; flex-direction: column; }
.spread { position: relative; perspective: 2200px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); flex: 1; min-height: 0; }
.turning-leaf { position: absolute; z-index: 1; inset: 0 auto 0 0; width: 50%; pointer-events: none; transform-style: preserve-3d; animation-duration: 580ms; animation-timing-function: cubic-bezier(.33, .05, .26, 1); animation-fill-mode: both; }
.turning-leaf.forward { left: 50%; transform-origin: left center; animation-name: turn-forward; }
.turning-leaf.backward { transform-origin: right center; animation-name: turn-backward; }
.leaf-face { position: absolute; inset: 0; backface-visibility: hidden; box-shadow: 0 4px 14px #4e291e35; }
.leaf-face.leaf-back { transform: rotateY(180deg); }
.turning .pages button { cursor: var(--cursor-default); }
@keyframes turn-forward { to { transform: rotateY(-180deg); } }
@keyframes turn-backward { to { transform: rotateY(180deg); } }
@media (prefers-reduced-motion: reduce) { .turning-leaf { animation-duration: 1ms; } }
.pages { display: flex; align-items: center; justify-content: space-between; gap: var(--ui-space-20); padding: var(--ui-space-20) var(--ui-space-48); border-top: 1px solid #be957069; color: #765044; font-size: 28px; font-variant-numeric: tabular-nums; }
.pages button { --button-size: 52px; --button-fill: #f4e3c2; --button-hover: #ebcf9b; --button-border: #a87d66; min-width: max(140px, var(--min-touch)); padding-inline: 14px; color: var(--ui-wine-ink); font-size: max(27px, calc(var(--min-touch) / 4)); }
.book:focus { outline: none; }
.book button:focus-visible { outline: 3px solid #a35369; outline-offset: -5px; }
.index-page { padding: var(--ui-space-48); overflow: auto; }
.tutorial { font: 500 34px/1.2 var(--ui-font); color: var(--ui-wine-ink); margin: 0 0 var(--ui-space-32); }
.clues { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--ui-space-20); }
.clue { min-height: 220px; padding: var(--ui-space-20); background: #fff5dc; border: 3px dashed #b08d57; border-radius: 10px; font-size: 28px; line-height: 1.28; overflow-wrap: anywhere; }
.clue-art { float: right; width: 76px; height: 76px; object-fit: contain; margin: -4px 0 2px 6px; }
.clue p { margin: var(--ui-space-12) 0 0; }
.express-title { grid-column: 1 / -1; margin: 0; font-size: 36px; }
.shadow-count, .express-empty { grid-column: 1 / -1; margin: 0; font-size: 32px; }
.unknown { display: flex; height: 100%; align-items: center; justify-content: center; font-size: 96px; opacity: .4; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .book { width: min(2040px, 100%); height: 100%; }
    .tabs { gap: 8px; padding: 12px 16px 0; overflow-x: auto; }
    .tabs .close-button { position: sticky; right: 0; z-index: 1; background: var(--ui-panel); }
    .tabs button:not(.close-button) { flex-shrink: 0; font-size: var(--mobile-small); padding-inline: 12px; }
    .diary, .index-page { margin: 0 16px 16px; }
    .pages { padding: 12px 20px; font-size: var(--mobile-small); gap: 12px; }
    .index-page { padding: 24px; }
    .tutorial, .shadow-count, .express-empty { font-size: var(--mobile-text); }
    .clues { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .clue { font-size: var(--mobile-text); }
    .express-title { font-size: var(--mobile-title); }
}
</style>
