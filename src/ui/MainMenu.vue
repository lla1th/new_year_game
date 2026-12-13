<script setup lang="ts">
import { computed, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { loadGame } from '../state/SaveService';
import { gameState } from '../state/gameState';
import SettingsPanel from './SettingsPanel.vue';
import AchievementsPage from './AchievementsPage.vue';
import { album } from '../game/achievements/album';
import { ACHIEVEMENTS } from '../game/achievements/achievements';

const emit = defineEmits<{ start: []; continue: []; arcade: [] }>();
const t = (k: string) => getGameData()!.texts.t(k);
const [titlePrefix, title] = t('ui.title').split(': ');

const save = ref(loadGame());
const view = ref<'main' | 'confirm' | 'settings' | 'achievements'>('main');
const flakes = Array.from({ length: 60 }, (_, i) => ({
    left: `${(i * 37) % 100}%`, delay: `${-(i * 0.73) % 10}s`, duration: `${7 + (i % 5) * 1.5}s`, size: `${6 + (i % 4) * 3}px`,
}));
const canPlayArcade = computed(() => gameState.completed || save.value?.completed || save.value?.flags.GAME_COMPLETED);
const canContinue = computed(() => {
    const current = save.value;
    return current && !current.flags.GAME_COMPLETED
        && !(current.completed && current.levelId === 'HOME' && current.screenId === 'party');
});

function onStart () {
    if (save.value) view.value = 'confirm';
    else emit('start');
}
</script>

<template>
    <div class="menu full-bleed" data-test="main-menu">
        <div class="snow" aria-hidden="true"><i v-for="(f, i) in flakes" :key="i" :style="{ left: f.left, animationDelay: f.delay, animationDuration: f.duration, width: f.size, height: f.size }" /></div>
        <div class="main" :class="{ dimmed: view !== 'main' }" :inert="view !== 'main'">
            <h1 :aria-label="t('ui.title')"><span>{{ titlePrefix }}:</span>{{ title }}</h1>
            <div class="buttons">
                <button v-if="canContinue" class="brass-button primary" data-test="menu-continue" @click="emit('continue')">{{ t('ui.menu.continue') }}</button>
                <button v-if="canPlayArcade" class="brass-button" :class="{ primary: !canContinue }" data-test="menu-arcade" @click="emit('arcade')">{{ t('ui.arcade.title') }}</button>
                <button class="brass-button" :class="{ primary: !canContinue && !canPlayArcade }" data-test="menu-start" @click="onStart">{{ t(save ? 'ui.menu.restart' : 'ui.menu.start') }}</button>
                <button class="brass-button secondary" :class="{ fresh: album.fresh.length }" data-test="menu-achievements" @click="view = 'achievements'">{{ t('ui.menu.achievements') }} <small class="count">{{ album.unlocked.length }}/{{ ACHIEVEMENTS.length }}</small></button>
                <button class="brass-button secondary" data-test="menu-settings" @click="view = 'settings'">{{ t('ui.menu.settings') }}</button>
            </div>
        </div>
        <div v-if="view !== 'main'" class="ui-scrim">
            <section v-if="view === 'confirm'" class="confirm brass-panel" aria-labelledby="restart-title">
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
            <SettingsPanel v-else @back="view = 'main'" />
        </div>
    </div>
</template>

<style scoped>
.menu { position: absolute; inset: 0; background: var(--ui-night) url('/assets/img/ui/logo_bg.png') center / cover no-repeat; color: var(--ui-cream); pointer-events: auto; overflow: hidden; }
.snow { position: absolute; inset: 0; pointer-events: none; }
.snow i { position: absolute; top: -20px; border-radius: 50%; background: #fff6db; opacity: .45; animation: fall linear infinite; }
@keyframes fall { to { transform: translateY(1120px); } }
@media (prefers-reduced-motion: reduce) { .snow { display: none; } }
.main { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; padding: calc(186px + var(--oy, 0px)) var(--ui-edge) var(--ui-edge); gap: var(--ui-space-64); overflow-y: auto; }
.main.dimmed { visibility: hidden; }
h1 { margin: 0; font-size: 146px; font-weight: 800; font-variation-settings: var(--ui-display-style); line-height: 1.08; letter-spacing: -.025em; text-align: center; color: var(--ui-cream); text-shadow: 0 4px #78472f, 0 9px 22px #080f24; }
h1 span { display: flex; align-items: center; justify-content: center; gap: 26px; margin: 0 0 10px; color: var(--ui-gold); font-size: 44px; font-weight: 650; font-variation-settings: normal; letter-spacing: 0; }
h1 span::before, h1 span::after { content: ''; width: 100px; height: 1px; background: linear-gradient(90deg, transparent, var(--ui-brass)); }
h1 span::after { transform: scaleX(-1); }
.buttons { display: grid; gap: var(--ui-space-12); width: 350px; max-width: 100%; }
button { font-size: max(32px, calc(var(--min-touch) / 3.8)); }
.confirm { width: 900px; padding: var(--ui-space-48) var(--ui-space-64); text-align: center; }
.confirm p { margin: var(--ui-space-20) 0 var(--ui-space-32); color: var(--ui-muted); font-size: 34px; line-height: 1.35; }
.confirm-actions { display: flex; justify-content: center; gap: var(--ui-space-20); }
.confirm-actions button { flex: 1; }
.buttons .count { opacity: .7; font-size: .75em; }
.buttons .fresh::after { content: ''; position: absolute; top: -6px; right: -6px; width: 22px; height: 22px; border-radius: 50%; background: #d8434f; border: 3px solid var(--ui-cream); }
.album-book { position: relative; width: 1500px; height: 860px; box-sizing: border-box; padding: 70px var(--ui-space-20) var(--ui-space-32); background: var(--ui-panel-fill); border: 3px solid var(--ui-brass); border-radius: 20px; box-shadow: 0 30px 70px #1c1020b0; color: var(--ui-ink); }
.album-book .close-button { position: absolute; top: 10px; right: 26px; }
.album-page { height: 100%; box-sizing: border-box; padding: var(--ui-space-32) var(--ui-space-48); overflow: auto; border-radius: 7px; background: var(--ui-paper); }
</style>
