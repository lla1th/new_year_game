<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { loadGame } from '../state/SaveService';
import { gameState } from '../state/gameState';
import SettingsPanel from './SettingsPanel.vue';
import CloseButton from './CloseButton.vue';
import AchievementsPage from './AchievementsPage.vue';
import Artbook from './Artbook.vue';
import { canAccessArtbook, hasCompletedAdventure } from '../game/artbook';
import { dismissHomeScreenHint, homeScreenHintNeeded } from './homeScreenHint';
import AdventureTitle from './AdventureTitle.vue';
import MenuAmbience from './MenuAmbience.vue';
import { album } from '../game/achievements/album';
import { ACHIEVEMENTS } from '../game/achievements/achievements';

const emit = defineEmits<{ start: []; continue: []; walk: []; arcade: [] }>();
const props = defineProps<{ debug?: boolean }>();
const t = (k: string) => getGameData()!.texts.t(k);
const [titlePrefix, title] = t('ui.title').split(': ');
const titleArtwork = `${import.meta.env.BASE_URL}assets/img/ui/adventure-title.png`;

const save = ref(loadGame());
const view = ref<'main' | 'homeHint' | 'confirm' | 'settings' | 'achievements' | 'artbook'>(homeScreenHintNeeded() ? 'homeHint' : 'main');
const artbookButton = ref<HTMLButtonElement | null>(null);
const canPlayArcade = computed(() => hasCompletedAdventure(gameState.completed, save.value));
const canOpenArtbook = computed(() => canAccessArtbook(canPlayArcade.value, !!props.debug));
const canContinue = computed(() => {
    const current = save.value;
    return current && !current.flags.GAME_COMPLETED
        && !(current.completed && current.levelId === 'HOME' && current.screenId === 'party');
});

function onStart () {
    if (save.value) view.value = 'confirm';
    else emit('start');
}

function closeHomeHint () {
    dismissHomeScreenHint();
    view.value = 'main';
}

function closeArtbook () {
    view.value = 'main';
    void nextTick(() => artbookButton.value?.focus());
}
</script>

<template>
    <div class="menu full-bleed" data-test="main-menu">
        <MenuAmbience :active="view === 'main'" />
        <div class="main" :class="{ dimmed: view !== 'main' }" :inert="view !== 'main'">
            <AdventureTitle :series="t('ui.seriesTitle')" :episode-prefix="titlePrefix" :episode-name="title" :artwork="titleArtwork" />
            <div class="buttons">
                <button v-if="canContinue" class="brass-button primary" data-test="menu-continue" @click="emit('continue')">{{ t('ui.menu.continue') }}</button>
                <button v-if="save?.flags.GAME_COMPLETED && save.flags.MIDNIGHT" class="brass-button" data-test="menu-walk" @click="emit('walk')">{{ t('ui.walk') }}</button>
                <button v-if="canPlayArcade" class="brass-button" :class="{ primary: !canContinue }" data-test="menu-arcade" @click="emit('arcade')">{{ t('ui.arcade.title') }}</button>
                <button class="brass-button" :class="{ primary: !canContinue && !canPlayArcade }" data-test="menu-start" @click="onStart">{{ t(save ? 'ui.menu.restart' : 'ui.menu.start') }}</button>
                <button class="brass-button" :class="{ fresh: album.fresh.length }" data-test="menu-achievements" @click="view = 'achievements'">{{ t('ui.menu.achievements') }} <small class="count">{{ album.unlocked.length }}/{{ ACHIEVEMENTS.length }}</small></button>
                <button v-if="canOpenArtbook" ref="artbookButton" class="brass-button" data-test="menu-artbook" @click="view = 'artbook'">{{ t('ui.menu.artbook') }}</button>
                <button class="brass-button" data-test="menu-settings" @click="view = 'settings'">{{ t('ui.menu.settings') }}</button>
            </div>
        </div>
        <div v-if="view !== 'main'" class="ui-scrim">
            <section v-if="view === 'homeHint'" class="confirm brass-panel" aria-labelledby="home-hint-title" data-test="home-hint">
                <h2 id="home-hint-title" class="panel-title">{{ t('ui.homeHint.title') }}</h2>
                <p>{{ t('ui.homeHint.steps') }}</p>
                <p>{{ t(save ? 'ui.homeHint.hasSave' : 'ui.homeHint.noSave') }}</p>
                <div class="confirm-actions">
                    <button class="brass-button primary" data-test="home-hint-close" @click="closeHomeHint">{{ t('ui.homeHint.close') }}</button>
                </div>
            </section>
            <section v-else-if="view === 'confirm'" class="confirm brass-panel" aria-labelledby="restart-title">
                <h2 id="restart-title" class="panel-title">{{ t('ui.menu.restart') }}?</h2>
                <p>{{ t('ui.menu.restartNotice') }}</p>
                <div class="confirm-actions">
                    <button class="brass-button primary" data-test="confirm-no" @click="view = 'main'">{{ t('ui.back') }}</button>
                    <button class="brass-button" data-test="confirm-yes" @click="emit('start')">{{ t('ui.menu.restart') }}</button>
                </div>
            </section>
            <section v-else-if="view === 'achievements'" class="album-book brass-panel" :aria-label="t('ui.menu.achievements')">
                <CloseButton class="corner" :label="t('ui.back')" data-test="achievements-close" @click="view = 'main'" />
                <div class="album-page"><AchievementsPage /></div>
            </section>
            <Artbook v-else-if="view === 'artbook' && canOpenArtbook" @back="closeArtbook" />
            <SettingsPanel v-else @back="view = 'main'" />
        </div>
    </div>
</template>

<style scoped>
.menu { position: absolute; inset: 0; isolation: isolate; background: var(--ui-night); color: var(--ui-cream); pointer-events: auto; overflow: hidden; }
.main { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; padding: var(--ui-edge); gap: 24px; overflow-y: auto; }
/* Equal outer margins center the whole title + buttons group when it fits.
   On short screens auto margins collapse to zero, keeping the top reachable by scrolling. */
.main > :first-child { margin-block-start: auto; }
.main.dimmed { visibility: hidden; }
/* Главное действие — крупная золотая кнопка во всю ширину, остальные парами; непарная последняя — тоже во всю ширину. */
.buttons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--ui-space-16); width: 640px; max-width: 100%; flex: none; margin-block-end: auto; }
.buttons button { --button-size: 72px; padding-inline: 12px; font-size: max(28px, calc(var(--min-touch) / 4)); }
.buttons .primary { --button-size: 88px; grid-column: 1 / -1; margin-bottom: var(--ui-space-8); font-size: max(40px, calc(var(--min-touch) / 3)); }
.buttons > button:nth-child(even):last-child { grid-column: 1 / -1; }
.confirm { width: 900px; padding: 64px 76px 76px; text-align: center; }
.confirm p { margin: var(--ui-space-24) 0 var(--ui-space-32); color: var(--ui-muted); font-size: 32px; line-height: 1.35; }
.confirm-actions { display: flex; justify-content: center; gap: var(--ui-space-24); }
.confirm-actions button { --button-size: 72px; flex: 1; font-size: max(32px, calc(var(--min-touch) / 3.8)); }
.buttons .count { opacity: .8; font-size: .8em; }
.buttons .fresh::after { content: ''; position: absolute; top: -6px; right: -6px; width: 22px; height: 22px; border-radius: 50%; background: #d8434f; border: 3px solid var(--ui-cream); }
.menu > .ui-scrim { inset: 0; padding: var(--ui-edge) var(--ui-edge) max(var(--ui-edge), var(--home, 0px)); }
.album-book { position: relative; width: 1516px; height: 984px; padding: max(128px, calc(var(--min-touch) + 72px)) 64px 64px; color: var(--ui-ink); }
.album-page { height: 100%; box-sizing: border-box; padding: 40px; border-radius: 16px; background: var(--ui-page-fill); }
@media (orientation: landscape) and (max-height: 560px) { .main { gap: 18px; } }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    /* Телефон: логотип слева, кнопки справа — вертикали на оба не хватает. */
    .main { display: grid; grid-template-columns: minmax(0, 54fr) minmax(0, 46fr); align-content: safe center; align-items: center; gap: calc(16 * var(--css)); padding: var(--ui-edge) var(--ui-edge) max(var(--ui-edge), var(--home, 0px)); }
    .main > :first-child, .buttons { margin-block: 0; }
    .main :deep(.adventure-title) { width: 100%; height: auto; }
    .buttons { width: 100%; gap: calc(10 * var(--css)); }
    .buttons button { min-width: 0; padding: 4px 8px; font-size: calc(15 * var(--css)); }
    .buttons .primary { --button-size: calc(52 * var(--css)); margin-bottom: 0; font-size: calc(21 * var(--css)); }
    .confirm { width: min(calc(620 * var(--css)), 100%); padding: calc(20 * var(--css)) calc(32 * var(--css)) calc(26 * var(--css)); }
    .confirm p { margin: calc(8 * var(--css)) 0; font-size: var(--mobile-text); }
    .album-book { width: 100%; height: 100%; padding: calc(20 * var(--css)) calc(80 * var(--css)) calc(20 * var(--css)) calc(20 * var(--css)); }
    .album-book > .corner { top: calc(18 * var(--css)); right: calc(20 * var(--css)); }
    .album-page { padding: calc(12 * var(--css)); border-radius: calc(8 * var(--css)); }
}
</style>
