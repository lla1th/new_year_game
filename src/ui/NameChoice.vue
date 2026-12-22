<script setup lang="ts">
import { getGameData } from '../game/data/gameData';
import { bus } from '../events';

const t = (k: string) => getGameData()!.texts.t(k);
const pick = (option: 1 | 2 | 3) => bus.emit('name:pick', { option });
</script>

<template>
    <div class="ui-scrim" data-test="name-choice">
        <div class="box brass-panel">
            <h2 class="panel-title">{{ t('name.title') }}</h2>
            <button class="brass-button" data-test="name-1" @click="pick(1)">{{ t('name.option.1') }}</button>
            <button class="brass-button" data-test="name-2" @click="pick(2)">{{ t('name.option.2') }}</button>
            <!-- «Марат» недоступен: серая, но кликабельная — шпиц отвечает репликой автора -->
            <button class="locked plain brass-button" data-test="name-3" @click="pick(3)">{{ t('name.option.3') }}</button>
        </div>
    </div>
</template>

<style scoped>
.box { display: grid; width: 746px; gap: var(--ui-space-24); padding: 64px 76px 76px; }
h2 { margin-bottom: var(--ui-space-16); }
button { --button-size: 72px; font-size: max(32px, calc(var(--min-touch) / 2.75)); }
.brass-button.locked { --button-fill: #39303d; --button-border: #a38c86; color: #e1ccbd; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .box { width: min(calc(420 * var(--css)), 100%); gap: calc(10 * var(--css)); padding: calc(22 * var(--css)) calc(40 * var(--css)) calc(30 * var(--css)); }
    h2 { margin-bottom: calc(6 * var(--css)); }
}
</style>
