<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { SHADOW_FLAGS, shadowCount } from '../game/systems/shadowSightings';
import { passengerLocation } from '../game/levels/doorHints';
import { SUSPECT_IDS, type SuspectId } from '../puzzles/logic/case';
import { currentGoalKey } from '../game/levels/goals';
import { townLeads } from '../scenes/town';
import { passengerPlaces } from '../scenes/station/passengers';
import { notebookView } from '../game/notebook/view';
import type { ClueId } from '../game/data/types';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';
import { clueCloseup } from './clueCloseup';
import CloseButton from './CloseButton.vue';
import { vGameScroll } from './gameScroll';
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
const clueText = (id: ClueId) => t((id === 'CLUE_STAR_HAIR' || id === 'CLUE_HATBOX') && gameState.hasFlag('EXPRESS_SOLVED')
    ? `clue.${id}.solved`
    : `clue.${id}.text`);
const tab = ref<Tab>('diary');
const sightings = computed(() => shadowCount(gameState));
const goal = computed(() => currentGoalKey(flag => gameState.hasFlag(flag)));
const leads = computed(() => townLeads(f => gameState.hasFlag(f), c => gameState.hasClue(c)));
const passengers = computed(() => {
    const places = (next: boolean) => passengerPlaces(f => gameState.hasFlag(f), next)
        .map(({ room, people }) => t('map.STATION.' + room) + ' — ' + people.map(id => t('station.' + id + '.name')).join(', '))
        .join(' · ');
    const now = places(false), next = places(true);
    return { now, next: now === next ? '' : next };
});
const witness = ref<SuspectId>('samovarova');
const locationKey = computed(() => passengerLocation(witness.value, f => gameState.hasFlag(f)) ?? 'hint.EXPRESS_WHERE.restaurant');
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
        <section ref="book" class="book brass-panel" role="dialog" tabindex="-1" :aria-label="t('notebook.title')" @keydown.left.prevent="turn(-1)" @keydown.right.prevent="turn(1)">
            <div class="tabs">
                <button v-for="k in tabs" :key="k" class="tab brass-button" :class="{ fresh: k === 'album' && album.fresh.length }" :aria-pressed="tab === k" :data-test="`nb-tab-${k}`" @click="selectTab(k)">{{ t(`notebook.tab.${k}`) }}</button>
            </div>
            <CloseButton class="corner" :label="t('notebook.diary.close')" data-test="nb-close" @click="close" />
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
                    <button class="brass-button plain" :disabled="page === 0" data-test="diary-prev" @click="turn(-1)">← {{ t('notebook.diary.prev') }}</button>
                    <span v-if="goal" class="goal" data-test="diary-goal"><b>{{ t('notebook.goal') }}</b> {{ t(goal) }}</span>
                    <span class="count" data-test="diary-page" aria-live="polite">{{ page + 1 }} / {{ view.diary.length }}</span>
                    <button class="brass-button plain" :disabled="page >= view.diary.length - 1" data-test="diary-next" @click="turn(1)">{{ t('notebook.diary.next') }} →</button>
                </nav>
            </div>
            <div v-else v-game-scroll.outside class="index-page">
                <p v-if="tutorial && tab === 'clues'" class="tutorial" data-test="nb-tutorial">{{ t(`ui.notebook.tutorial.${tab}`) }}</p>
                <div v-if="tab === 'clues'" class="clues">
                    <section v-if="leads.length" class="shadow-count" data-test="town-leads">
                        <b>{{ t('town.lead.title') }}</b>
                        <div v-for="key in leads" :key="key">{{ t(key) }}</div>
                    </section>
                    <p v-if="sightings" class="shadow-count" data-test="shadow-count">{{ t('shadow.count') }} {{ sightings }} / {{ SHADOW_FLAGS.length }}</p>
                    <div v-for="(c, i) in view.clues" :key="i" class="clue" :data-test="`nb-clue-${i}`">
                        <template v-if="c.id">
                            <img v-if="clueCloseup(c.id)" class="closeup" :src="clueCloseup(c.id)!" loading="lazy" alt="" />
                            <img v-else-if="clueArt[c.id]" class="clue-art" :src="clueArt[c.id]" alt="" />
                            <b>{{ t(`clue.${c.id}.title`) }}</b>
                            <p>{{ clueText(c.id) }}</p>
                        </template>
                        <span v-else class="unknown">{{ t('notebook.clue.unknown') }}</span>
                    </div>
                </div>
                <div v-else-if="tab === 'murder'" class="clues">
                    <h3 class="express-title">{{ t('notebook.express.title') }}</h3>
                    <section v-if="gameState.hasFlag('EXPRESS_LEKHA_BRIEFED') && !gameState.hasFlag('EXPRESS_VERDICT')" class="shadow-count" data-test="passenger-places">
                        <b>{{ t('town.passengers') }}</b>
                        <div>{{ passengers.now }}</div>
                        <div v-if="passengers.next">{{ t('town.next') }} {{ passengers.next }}</div>
                    </section>
                    <div class="witness">
                        <label>Где сейчас
                            <select v-model="witness" data-test="witness-location">
                                <option v-for="who in SUSPECT_IDS" :key="who" :value="who">{{ getGameData()!.texts.name(who) }}</option>
                            </select>
                        </label>
                        <p>{{ t(locationKey) }}</p>
                        <p v-if="gameState.hasFlag('EXP_GROMOV_HEARD') && !gameState.hasFlag('EXP_GROMOV_BOOK') && goal">{{ t(goal) }}</p>
                        <p v-else-if="gameState.hasFlag('EXP_LIST_SEEN') && !gameState.hasFlag('EXP_GROMOV_LIST')">На койке Самоваровой видела список с заклеенной строкой.</p>
                    </div>
                    <p v-if="!view.express.length" class="express-empty">{{ t('notebook.empty.murder') }}</p>
                    <div v-for="c in view.express" :key="c" class="clue express" :data-test="`nb-express-${c}`">
                        <img v-if="clueCloseup(c)" class="closeup" :src="clueCloseup(c)!" loading="lazy" alt="" />
                        <b>{{ t(`clue.${c}.title`) }}</b><p>{{ t(`clue.${c}.text`) }}</p>
                    </div>
                </div>
                <ComicAlbum v-else-if="tab === 'album'" />
            </div>
        </section>
    </div>
</template>

<style scoped>
.book { position: relative; width: 1516px; height: 984px; max-height: 100%; box-sizing: border-box; display: flex; flex-direction: column; padding: 48px 64px 64px; overflow: visible !important; color: var(--ui-ink); }
.tabs { display: flex; gap: var(--ui-space-16); padding: 0 96px var(--ui-space-24) 40px; flex: none; }
.tab { font-size: max(28px, calc(var(--min-touch) / 3)); }
.tab.fresh::after { content: ''; position: absolute; top: -7px; right: -7px; width: 22px; height: 22px; border-radius: 50%; background: #d8434f; border: 3px solid var(--ui-paper); }
.diary, .index-page { flex: 1; min-height: 0; border-radius: 16px; background: var(--ui-page-fill); box-shadow: 0 4px 12px #0a051080; }
.diary { position: relative; overflow: hidden; }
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
.pages { display: flex; align-items: center; justify-content: space-between; gap: var(--ui-space-24); padding: var(--ui-space-24) var(--ui-space-48); border-top: 1px solid #be957069; color: #765044; font-size: 28px; font-variant-numeric: tabular-nums; }
.goal { flex: 1; min-width: 0; text-align: center; color: var(--ui-ink); line-height: 1.15; }
.count { white-space: nowrap; }
.pages button { --button-size: 52px; --button-fill: #f4e3c2; --button-border: #a87d66; min-width: max(140px, var(--min-touch)); padding-inline: 14px; color: var(--ui-wine-ink); font-size: max(27px, calc(var(--min-touch) / 4)); }
.book:focus { outline: none; }
.book button:focus-visible { outline: 3px solid #a35369; outline-offset: -5px; }
.index-page { padding: 40px; overflow: auto; overscroll-behavior: contain; }
.tutorial { font: 500 34px/1.2 var(--ui-font); color: var(--ui-wine-ink); margin: 0 0 var(--ui-space-32); }
.clues { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--ui-space-24); }
.clue { min-height: 264px; box-sizing: border-box; padding: var(--ui-space-24); background: #fffaf0; border: 2px solid #c79973; border-radius: 16px; box-shadow: 0 4px #dbc09a; font-size: 28px; line-height: 1.3; text-wrap: pretty; }
.clue:has(.unknown) { background: none; border: 3px dashed #b08d57; box-shadow: none; }
.clue b { display: block; color: var(--ui-wine-ink); font-size: 32px; line-height: 1.15; }
.clue-art { float: right; width: 76px; height: 76px; object-fit: contain; margin: -4px 0 2px 6px; }
.closeup { display: block; width: calc(100% + 2 * var(--ui-space-24)); margin: calc(-1 * var(--ui-space-24)) calc(-1 * var(--ui-space-24)) var(--ui-space-16); aspect-ratio: 16 / 9; object-fit: cover; border-radius: 13px 13px 0 0; }
.clue p { margin: var(--ui-space-16) 0 0; }
.witness { grid-column: 1 / -1; font-size: 32px; }
.witness p { margin: 8px 0; }
.witness select { font: inherit; color: inherit; padding: 4px 14px; background: #fff1c8; border-radius: 12px; }
.express-title { grid-column: 1 / -1; margin: 0; font-size: 36px; }
.shadow-count, .express-empty { grid-column: 1 / -1; margin: 0; font-size: 32px; }
.unknown { display: flex; height: 100%; align-items: center; justify-content: center; font-size: 96px; opacity: .4; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .book { width: 100%; height: 100%; padding: calc(12 * var(--css)) calc(30 * var(--css)) calc(20 * var(--css)) calc(20 * var(--css)); }
    .book > .corner { top: calc(11 * var(--css)); right: calc(20 * var(--css)); }
    .tabs { gap: calc(8 * var(--css)); padding: 0 calc(54 * var(--css)) calc(8 * var(--css)) calc(14 * var(--css)); }
    .tab { padding-inline: calc(12 * var(--css)); font-size: calc(15 * var(--css)); }
    .pages { padding: 12px 20px; font-size: var(--mobile-small); gap: 12px; }
    .index-page { padding: calc(12 * var(--css)); }
    .tutorial, .shadow-count, .express-empty { font-size: var(--mobile-text); }
    .tutorial { margin-bottom: 16px; }
    .clues { grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(var(--mobile-text) * 14)), 1fr)); gap: calc(10 * var(--css)); }
    .clue { min-height: calc(110 * var(--css)); padding: calc(10 * var(--css)); border-radius: calc(8 * var(--css)); font-size: var(--mobile-text); }
    .closeup { width: calc(100% + 20 * var(--css)); margin: calc(-10 * var(--css)) calc(-10 * var(--css)) calc(6 * var(--css)); }
    .clue b { font-size: calc(16 * var(--css)); }
    .express-title { font-size: var(--mobile-title); }
}
</style>
