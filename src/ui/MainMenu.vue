<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { loadGame } from '../state/SaveService';
import { gameState } from '../state/gameState';
import SettingsPanel from './SettingsPanel.vue';
import AchievementsPage from './AchievementsPage.vue';
import Artbook from './Artbook.vue';
import { canAccessArtbook, hasCompletedAdventure } from '../game/artbook';
import { dismissHomeScreenHint, homeScreenHintNeeded } from './homeScreenHint';
import AdventureTitle from './AdventureTitle.vue';
import MenuAmbience from './MenuAmbience.vue';
import { album } from '../game/achievements/album';
import { ACHIEVEMENTS } from '../game/achievements/achievements';

const emit = defineEmits<{ start: []; continue: []; arcade: [] }>();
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
                <button v-if="canPlayArcade" class="brass-button" :class="{ primary: !canContinue }" data-test="menu-arcade" @click="emit('arcade')">{{ t('ui.arcade.title') }}</button>
                <button class="brass-button" :class="{ primary: !canContinue && !canPlayArcade }" data-test="menu-start" @click="onStart">{{ t(save ? 'ui.menu.restart' : 'ui.menu.start') }}</button>
                <button class="brass-button secondary" :class="{ fresh: album.fresh.length }" data-test="menu-achievements" @click="view = 'achievements'">{{ t('ui.menu.achievements') }} <small class="count">{{ album.unlocked.length }}/{{ ACHIEVEMENTS.length }}</small></button>
                <button v-if="canOpenArtbook" ref="artbookButton" class="brass-button secondary" data-test="menu-artbook" @click="view = 'artbook'">{{ t('ui.menu.artbook') }}</button>
                <button class="brass-button secondary" data-test="menu-settings" @click="view = 'settings'">{{ t('ui.menu.settings') }}</button>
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
            <section v-else-if="view === 'achievements'" class="album-book" :aria-label="t('ui.menu.achievements')">
                <button class="close-button brass-button secondary" :aria-label="t('ui.back')" data-test="achievements-close" @click="view = 'main'">×</button>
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
.buttons { display: grid; gap: var(--ui-space-12); width: 390px; max-width: 100%; flex: none; margin-block-end: auto; }
.buttons:has(> button:nth-child(6)) { display: flex; flex-wrap: wrap; justify-content: center; width: 890px; }
.buttons:has(> button:nth-child(6)) button { flex: 0 0 calc(50% - 6px); }
@media (orientation: landscape) and (max-height: 700px) {
    .buttons:has(> button:nth-child(5)) { display: flex; flex-wrap: wrap; justify-content: center; width: 890px; }
    .buttons:has(> button:nth-child(5)) button { flex: 0 0 calc(50% - 6px); }
}
@media (orientation: landscape) and (max-height: 560px) {
    .main { gap: 18px; }
    .buttons { display: flex; flex-wrap: wrap; justify-content: center; width: 890px; }
    .buttons button { flex: 0 0 calc(50% - 6px); }
}
button { font-size: max(32px, calc(var(--min-touch) / 3.8)); }
.confirm { width: 900px; padding: var(--ui-space-48) var(--ui-space-64); text-align: center; }
.confirm p { margin: var(--ui-space-20) 0 var(--ui-space-32); color: var(--ui-muted); font-size: 34px; line-height: 1.35; }
.confirm-actions { display: flex; justify-content: center; gap: var(--ui-space-20); }
.confirm-actions button { flex: 1; }
.buttons .count { opacity: .7; font-size: .75em; }
.buttons .fresh::after { content: ''; position: absolute; top: -6px; right: -6px; width: 22px; height: 22px; border-radius: 50%; background: #d8434f; border: 3px solid var(--ui-cream); }
.menu > .ui-scrim { inset: 0; padding: var(--ui-edge); }
.album-book { position: relative; width: 1500px; height: 860px; box-sizing: border-box; padding: 70px var(--ui-space-20) var(--ui-space-32); background: var(--ui-panel-fill); border: 3px solid var(--ui-brass); border-radius: 20px; box-shadow: 0 30px 70px #1c1020b0; color: var(--ui-ink); }
.album-book { max-width: 100%; max-height: 100%; padding-top: max(70px, calc(var(--min-touch) + 22px)); }
.album-book .close-button { position: absolute; top: 10px; right: 26px; }
.album-page { height: 100%; box-sizing: border-box; padding: var(--ui-space-32) var(--ui-space-48); overflow: auto; border-radius: 7px; background: var(--ui-paper); }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .main { padding: var(--ui-edge); gap: 16px; }
    .main :deep(.adventure-title) { height: min(525px, 42%); }
    .main .buttons, .main .buttons:has(> button:nth-child(6)), .main .buttons:has(> button:nth-child(5)) {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); width: min(1650px, 100%); gap: 12px;
    }
    .buttons button { min-width: 0; padding: 8px 18px; }
    .main .buttons > button:nth-child(odd):last-child { grid-column: 1 / -1; }
    .confirm { width: min(1400px, 100%); padding: 32px; }
    .confirm p { font-size: var(--mobile-text); }
    /* The close button gets its own column: a short screen has no height to spare for a header. */
    .album-book { width: min(1900px, 100%); height: 100%; padding: 16px calc(var(--min-touch) + 28px) 16px 16px; }
    .album-book .close-button { top: 14px; right: 14px; }
    .album-page { padding: 24px; }
}
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) and (min-width: 740px) {
    /* Three buttons stand in one row, four stay 2×2; five or six stand in rows of three, a short last row is centred. */
    .main .buttons:has(> button:nth-child(3):last-child) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .main .buttons > button:nth-child(3):last-child { grid-column: auto; }
    .main .buttons:has(> button:nth-child(5)) { display: flex; flex-wrap: wrap; justify-content: center; }
    .main .buttons:has(> button:nth-child(5)) button { flex: 0 0 calc((100% - 24px) / 3); }
}
</style>
