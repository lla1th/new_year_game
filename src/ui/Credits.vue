<script setup lang="ts">
import { computed } from 'vue';
import { getGameData } from '../game/data/gameData';
import { gameState } from '../state/gameState';
import type { SpeakerId } from '../game/data/types';
import { MUSIC_CREDITS } from '../game/audio/musicCredits';

/** Credits: «Сделано с любовью для Ксюши», the cast (names from characters.json), then the music authors; ≈45 s, a click skips. */
const emit = defineEmits<{ done: [] }>();
const data = getGameData()!;
const CAST: SpeakerId[] = ['ksyusha', 'spitz', 'vasilisa', 'snail', 'nika', 'lekha', 'sveta', 'pryanya', 'fifa', 'bryuzgin'];
const names = computed(() => CAST.map(id => data.texts.name(id)));
</script>

<template>
    <div class="credits full-bleed" data-test="credits" @click="emit('done')">
        <div class="roll" @animationend="emit('done')">
            <h1>{{ data.texts.t('credits.title') }}</h1>
            <h2>{{ data.texts.t('credits.cast') }}</h2>
            <p v-for="n in names" :key="n" class="name">{{ n }}</p>
            <p v-if="gameState.hasFlag('FAIR_GALLERY_RECORD')" class="name" data-test="gallery-credit">{{ data.texts.t('gallery.credit') }}</p>
            <h2 class="music">{{ data.texts.t('credits.music') }}</h2>
            <p v-for="m in MUSIC_CREDITS" :key="m.id" class="track">«{{ m.title }}» — {{ m.author }} <span>({{ m.license }}, OpenGameArt.org)</span></p>
            <p class="end">{{ data.texts.t('ui.title') }}</p>
        </div>
        <button class="skip brass-button secondary" @click.stop="emit('done')">{{ data.texts.t('ui.skip') }}</button>
    </div>
</template>

<style scoped>
.credits { position: absolute; inset: 0; overflow: hidden; background: var(--ui-night-fill); color: var(--ui-cream); pointer-events: auto; cursor: var(--cursor-action); }
.roll { position: absolute; left: 0; right: 0; top: 100%; text-align: center; animation: roll 45s linear forwards; }
@keyframes roll { to { transform: translateY(calc(-100% - 1100px)); } }
h1 { font-size: 84px; font-variation-settings: var(--ui-display-style); color: var(--ui-gold); margin: 0 0 108px; }
h2 { font-size: 48px; color: var(--ui-muted); margin: 0 0 38px; }
.name { font-size: 44px; margin: 26px 0; }
.music { margin-top: 120px; }
.track { font-size: 32px; margin: 16px 0; }
.track span { color: var(--ui-muted); font-size: 26px; }
.end { font-size: 64px; color: var(--ui-gold); margin-top: 148px; }
.skip { position: absolute; right: 32px; bottom: max(32px, var(--home, 0px)); font-size: 29px; }
@media (prefers-reduced-motion: reduce) {
    .roll { inset: 0; overflow: auto; animation: none; padding: 110px 50px 90px; }
}
</style>
