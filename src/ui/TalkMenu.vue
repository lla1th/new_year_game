<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import type { TalkTopic } from '../game/data/schemas';
import { availableTopics, talkKey, topicMarksSeen } from '../game/talk/topics';
import { gameState } from '../state/gameState';
import CloseButton from './CloseButton.vue';
import { vGameScroll } from './gameScroll';

const props = defineProps<{ talkId: string }>();
const data = getGameData()!;
const t = (k: string) => data.texts.t(k);

const def = computed(() => data.talks[props.talkId]);
const speakerName = computed(() => (def.value ? data.texts.name(def.value.speaker) : ''));
// While a topic's dialog is on screen the menu is hidden and returns afterwards.
const playing = ref(false);
const available = computed(() => (def.value ? availableTopics(def.value, props.talkId, gameState) : []));
// Болтовня прячется за одной кнопкой: она играет первую ещё не просмотренную тему, а подсказка всегда последняя.
const chat = computed(() => available.value.find(t => t.chat));
const topics = computed(() => {
    const plain = available.value.filter(t => !t.chat);
    return [...plain.filter(t => !t.hint), ...(chat.value ? [chat.value] : []), ...plain.filter(t => t.hint)];
});
const label = (topic: TalkTopic) => t(topic.chat ? 'talk.chat.menu' : topic.menuKey);
const seen = (topic: TalkTopic) => topicMarksSeen(topic) && gameState.hasSeenTalk(talkKey(props.talkId, topic.id));

let offDialog: (() => void) | null = null;
function pick (topic: TalkTopic) {
    if (playing.value) return;
    if (topic.hint) {
        bus.emit('talk:close', { hint: true });
        return;
    }
    if (topic.evidence) {
        bus.emit('talk:close', { evidence: true });
        return;
    }
    if (!topic.dialog) return;
    const dialogId = topic.dialog;
    playing.value = true;
    offDialog = bus.on('dialog:end', e => {
        if (e.dialogId !== dialogId) return;
        offDialog?.();
        offDialog = null;
        if (topicMarksSeen(topic)) gameState.markTalkSeen(talkKey(props.talkId, topic.id));
        playing.value = false;
    });
    bus.emit('dialog:start', { dialogId });
}
const bye = () => bus.emit('talk:close', {});
onUnmounted(() => offDialog?.());
</script>

<template>
    <div v-show="!playing" class="ui-scrim" data-test="talk-menu">
        <div class="box brass-panel" :class="{ many: topics.length > 5 }">
            <CloseButton class="corner" :label="t('talk.bye')" data-test="talk-close" @click="bye" />
            <h2 class="panel-title">{{ speakerName }}</h2>
            <div v-game-scroll.outside class="topics"><button class="brass-button" v-for="topic in topics" :key="topic.id" :data-test="topic.chat ? 'talk-chat' : `talk-${topic.id}`" @click="pick(topic)">
                {{ label(topic) }}<span v-if="seen(topic)"> ✓</span>
            </button></div>
            <button class="bye brass-button secondary" data-test="talk-bye" @click="bye">{{ t('talk.bye') }}</button>
        </div>
    </div>
</template>

<style scoped>
.box { position: relative; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: var(--ui-space-32); width: 746px; padding: 64px 76px 76px; }
.box.many { width: 1208px; }
.panel-title { padding-inline: 80px; min-height: 1.1em; }
.topics { display: grid; grid-auto-rows: max-content; gap: var(--ui-space-24); min-height: 0; padding: 6px 6px 16px; overflow-y: auto; overscroll-behavior: contain; }
.many .topics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.box button:not(.corner) { --button-size: 72px; font-size: max(32px, calc(var(--min-touch) / 2.75)); text-wrap: balance; }
.many button:not(.corner) { font-size: max(28px, calc(var(--min-touch) / 2.75)); }
.bye { justify-self: center; width: 400px; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .box, .box.many { width: min(calc(640 * var(--css)), 100%); gap: calc(8 * var(--css)); padding: calc(22 * var(--css)) calc(32 * var(--css)) calc(26 * var(--css)); }
    .topics { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: calc(10 * var(--css)); }
    .topics > :only-child { grid-column: 1 / -1; }
    .bye { width: calc(200 * var(--css)); }
}
</style>
