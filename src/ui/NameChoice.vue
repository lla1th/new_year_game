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
            <button class="locked brass-button" data-test="name-3" @click="pick(3)">{{ t('name.option.3') }}</button>
        </div>
    </div>
</template>

<style scoped>
.box { display: grid; width: 580px; gap: var(--ui-space-12); padding: var(--ui-space-48) var(--ui-space-64); }
h2 { margin-bottom: var(--ui-space-12); }
button { font-size: 34px; }
.brass-button.locked { --button-fill: #39303d; --button-hover: #514052; --button-border: #a38c86; color: #e1ccbd; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .box { width: min(1100px, 100%); padding: 24px 40px; }
}
</style>
