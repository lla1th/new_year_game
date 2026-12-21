<script setup lang="ts">
import { getGameData } from '../game/data/gameData';
import type { ArcadePuzzle } from '../game/data/puzzles';
import { loadArcadeGalleryScores, loadArcadeProgress, loadFrostProgress } from '../state/SaveService';

const emit = defineEmits<{ play: [puzzle: ArcadePuzzle]; back: [] }>();
const { texts } = getGameData()!;
const artwork = `${import.meta.env.BASE_URL}assets/img/`;
const games: readonly { id: ArcadePuzzle; key: string; image: string; focus?: string }[] = [
    { id: 'P-FROST', key: 'frost', image: 'backgrounds/close_compartment_thawed.webp' },
    { id: 'X1-GALLERY', key: 'gallery', image: 'gallery/bg_gallery_stage.webp' },
    { id: 'P-BAKE', key: 'bake', image: 'backgrounds/bg_factory_hall_t23.webp', focus: '58% 60%' },
    { id: 'P-GEN', key: 'wires', image: 'backgrounds/bg_fair_backyard_wire_t23.webp', focus: '8% 70%' },
    { id: 'P-HIDE', key: 'hide', image: 'backgrounds/close_hide.webp', focus: '50% 70%' },
    { id: 'P-LOCK15', key: 'lock15', image: 'backgrounds/close_lock15.webp' },
];

/** Счёт под описанием: сколько пройдено или рекорд. Меню создаётся заново при каждом входе — числа свежие. */
const progress = loadArcadeProgress();
const galleryBest = Math.max(0, ...Object.values(loadArcadeGalleryScores()));
const counts: Partial<Record<ArcadePuzzle, number>> = {
    'P-FROST': loadFrostProgress()?.stage ?? 0,
    'X1-GALLERY': galleryBest,
    'P-BAKE': progress.bake,
    'P-GEN': progress.wires,
    'P-HIDE': progress.hide,
    'P-LOCK15': progress.fifteenBest ?? 0,
};
function stat (game: typeof games[number]): string {
    const n = counts[game.id] ?? 0;
    return n > 0 ? texts.t(`ui.arcade.${game.key}.stat`).replace('{n}', String(n)) : '';
}
</script>

<template>
    <section class="arcade full-bleed" aria-labelledby="arcade-title" data-test="arcade-menu">
        <div class="catalog">
            <header>
                <h1 id="arcade-title">{{ texts.t('ui.arcade.title') }}</h1>
                <button type="button" class="brass-button secondary" @click="emit('back')">{{ texts.t('ui.arcade.menu') }}</button>
            </header>
            <div class="games">
                <button v-for="game in games" :key="game.id" type="button" class="game" :data-test="`arcade-${game.key}`" @click="emit('play', game.id)">
                    <img :src="artwork + game.image" :style="game.focus ? { objectPosition: game.focus } : undefined" alt="" />
                    <span class="game-label">
                        <strong>{{ texts.t(`ui.arcade.${game.key}.title`) }}</strong>
                        <span>{{ texts.t(`ui.arcade.${game.key}.description`) }}</span>
                        <em v-if="stat(game)" :data-test="`arcade-${game.key}-stat`">{{ stat(game) }}</em>
                    </span>
                </button>
            </div>
        </div>
    </section>
</template>

<style scoped>
.arcade {
    position: absolute;
    display: grid;
    place-items: center;
    background: var(--ui-night-fill);
    color: var(--ui-cream);
    pointer-events: auto;
}
.catalog { width: min(1540px, calc(100% - 2 * var(--ui-edge))); }
header { display: flex; align-items: center; justify-content: space-between; gap: 30px; margin-bottom: 28px; }
h1 { margin: 0; font-size: 80px; line-height: 1.1; font-variation-settings: var(--ui-display-style); }
header button { font-size: 30px; }
.games { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
.game {
    display: grid;
    grid-template-rows: auto 1fr;
    padding: 0;
    overflow: hidden;
    color: inherit;
    background: var(--ui-panel-fill);
    border: 3px solid var(--ui-brass);
    border-radius: 20px;
    box-shadow: 0 16px 36px #080c1a8a;
    text-align: left;
}
.game:hover { border-color: var(--ui-gold); background: #522b38; }
.game img { display: block; width: 100%; aspect-ratio: 2.6; object-fit: cover; border-bottom: 2px solid var(--ui-brass); }
.game-label { display: grid; align-content: start; gap: 8px; padding: 18px 22px 20px; color: var(--ui-muted); font-size: 25px; line-height: 1.25; }
.game-label strong { color: var(--ui-cream); font-size: 32px; }
.game-label em { color: var(--ui-gold); font-style: normal; font-size: 24px; }
.game:first-child { border-color: var(--ui-gold); }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .arcade { display: block; overflow-y: auto; overscroll-behavior: contain; }
    .catalog { width: min(1900px, calc(100% - 2 * var(--ui-edge))); margin: var(--ui-edge) auto; }
    header { position: sticky; top: 0; z-index: 1; background: var(--ui-night); padding-block: 12px; margin-bottom: 16px; }
    h1 { font-size: var(--mobile-title); }
    .games { gap: 16px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .game-label { font-size: var(--mobile-small); padding: 12px 16px; }
    .game-label strong { font-size: var(--mobile-text); }
    .game-label em { font-size: var(--mobile-small); }
}
</style>
