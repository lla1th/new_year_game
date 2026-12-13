<script setup lang="ts">
import { getGameData } from '../game/data/gameData';
import type { ArcadePuzzle } from '../game/data/puzzles';

const emit = defineEmits<{ play: [puzzle: ArcadePuzzle]; back: [] }>();
const { texts } = getGameData()!;
const artwork = `${import.meta.env.BASE_URL}assets/img/`;
const games = [
    { id: 'P-FROST', key: 'frost', image: 'backgrounds/close_compartment_thawed.webp' },
    { id: 'X1-GALLERY', key: 'gallery', image: 'gallery/bg_gallery_stage.webp' },
    { id: 'P-BAKE', key: 'bake', image: 'backgrounds/close_bake.webp' },
    { id: 'P-GEN', key: 'wires', image: 'backgrounds/close_generator.webp' },
] as const;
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
                    <img :src="artwork + game.image" alt="" />
                    <span class="game-label">
                        <strong>{{ texts.t(`ui.arcade.${game.key}.title`) }}</strong>
                        <span>{{ texts.t(`ui.arcade.${game.key}.description`) }}</span>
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
header { display: flex; align-items: center; justify-content: space-between; gap: 30px; margin-bottom: 36px; }
h1 { margin: 0; font-size: 88px; line-height: 1.1; font-variation-settings: var(--ui-display-style); }
header button { font-size: 30px; }
.games { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; }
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
.game img { display: block; width: 100%; aspect-ratio: 1.7; object-fit: cover; border-bottom: 2px solid var(--ui-brass); }
.game-label { display: grid; align-content: start; gap: 10px; padding: 24px; color: var(--ui-muted); font-size: 27px; line-height: 1.28; }
.game-label strong { color: var(--ui-cream); font-size: 34px; }
.game:first-child { border-color: var(--ui-gold); }
</style>
