<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { ACHIEVEMENTS, type Achievement } from '../game/achievements/achievements';
import { album, comicsOpen, markAllSeen, markSeen, secretHidden } from '../game/achievements/album';
import { useMissingComics } from '../game/achievements/useMissingComics';
import { vGameScroll } from './gameScroll';
import ComicViewer from './ComicViewer.vue';

/** Страница «Достижения» главного меню: список ачивок с прогрессом; у полученной — кнопка комикса. */
const t = (k: string) => getGameData()!.texts.t(k);
const open = ref<Achievement | null>(null);
const missing = useMissingComics();
const isOpen = (a: Achievement) => album.unlocked.includes(a.id);
const done = computed(() => album.unlocked.length);
const percent = computed(() => Math.round(done.value / ACHIEVEMENTS.length * 100));
const comics = computed(comicsOpen);
onUnmounted(() => { if (!comics.value) markAllSeen(); });

function show (a: Achievement) {
    if (!comics.value || !isOpen(a)) return;
    open.value = a;
    markSeen(a.id);
}
</script>

<template>
    <div class="achievements" data-test="achievements">
        <template v-if="!open">
            <header>
                <h2>{{ t('ui.menu.achievements') }}</h2>
                <p class="counter" data-test="achievements-count">{{ t('ach.page.counter') }} {{ done }} / {{ ACHIEVEMENTS.length }}</p>
                <p v-if="!comics" class="spoiler" data-test="achievements-spoiler">{{ t('album.afterGame') }}</p>
                <div class="bar" role="progressbar" :aria-valuenow="done" aria-valuemin="0" :aria-valuemax="ACHIEVEMENTS.length"><i :style="{ width: `${percent}%` }" /></div>
            </header>
            <ul v-game-scroll class="list">
                <li v-for="a in ACHIEVEMENTS" :key="a.id" class="row" :class="{ locked: !isOpen(a), fresh: album.fresh.includes(a.id) }" :data-test="`ach-${a.id}`">
                    <span class="medal" aria-hidden="true">{{ isOpen(a) ? '★' : '?' }}</span>
                    <div class="text">
                        <b>{{ secretHidden(a) ? t('album.secret') : t(`ach.${a.id}.title`) }}</b>
                        <small>{{ secretHidden(a) ? t('album.secretHow') : t(`ach.${a.id}.how`) }}</small>
                    </div>
                    <button v-if="comics && isOpen(a)" class="brass-button plain comic" :data-test="`ach-comic-${a.id}`" @click="show(a)">{{ t('ach.page.comic') }}</button>
                </li>
            </ul>
        </template>
        <ComicViewer v-else :key="open.id" :id="open.id" :missing="missing.has(open.id)" :back-label="t('ach.page.back')" @select="show" @back="open = null" />
    </div>
</template>

<style scoped>
.achievements { height: 100%; display: flex; flex-direction: column; }
header { display: grid; grid-template-columns: auto 1fr; align-items: baseline; column-gap: var(--ui-space-32); margin-bottom: var(--ui-space-24); }
h2 { margin: 0; color: var(--ui-wine-ink); font-size: 52px; line-height: 1.1; }
.counter { margin: 0; justify-self: end; font-size: 32px; color: #855548; }
.spoiler { grid-column: 1 / -1; margin: var(--ui-space-16) 0 0; font-size: 26px; color: #855548; }
.bar { grid-column: 1 / -1; height: 18px; margin-top: var(--ui-space-16); border-radius: 9px; background: #e3c9a3; overflow: hidden; }
.bar i { display: block; height: 100%; background: linear-gradient(90deg, #d9a441, #f0c968); transition: width .4s ease; }
.list { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; align-content: start; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: max-content; gap: var(--ui-space-16) var(--ui-space-24); margin: 0; padding: 10px 40px 10px 0; list-style: none; }
.row { position: relative; display: flex; align-items: center; gap: var(--ui-space-24); min-height: 104px; padding: 12px 18px; color: var(--ui-ink); background: #fff8e6; border: 3px solid #c79973; border-radius: 10px; box-shadow: 0 3px 10px #70432633; }
.row.locked { background: #ead7b6; border-style: dashed; color: #7b5a48; }
.row.fresh::after { content: ''; position: absolute; top: -8px; right: -8px; width: 24px; height: 24px; border-radius: 50%; background: #d8434f; border: 3px solid var(--ui-paper); }
.medal { flex: none; display: flex; align-items: center; justify-content: center; width: 72px; height: 72px; border-radius: 50%; font-size: 42px; color: #fff8e6; background: radial-gradient(circle at 35% 30%, #f6d77c, #c48a2a); box-shadow: inset 0 -3px #8e5d1d; }
.locked .medal { color: #7b5a48; background: #d9c09a; box-shadow: none; opacity: .7; }
.text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; text-wrap: pretty; }
.text b { font-size: 28px; line-height: 1.15; }
.text small { font-size: 22px; line-height: 1.25; opacity: .85; }
.comic { --button-size: 56px; --button-fill: #f4e3c2; --button-border: #a87d66; flex: none; min-width: var(--min-touch); padding-inline: 16px; white-space: nowrap; color: var(--ui-wine-ink); font-size: 26px; }
@media (prefers-reduced-motion: reduce) { .bar i { transition: none; } }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    h2 { font-size: var(--mobile-title); }
    .counter, .text b { font-size: var(--mobile-text); }
    .spoiler, .text small { font-size: var(--mobile-small); }
    .list { grid-template-columns: 1fr; }
    .row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 16px; }
}
</style>
