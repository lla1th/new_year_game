<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import type { TalkTopic } from '../game/data/schemas';
import { availableTopics, talkKey, topicMarksSeen } from '../game/talk/topics';
import { gameState } from '../state/gameState';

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
        <div class="box brass-panel">
            <div v-if="speakerName" class="title">{{ speakerName }}</div>
            <button class="brass-button" v-for="topic in topics" :key="topic.id" :data-test="topic.chat ? 'talk-chat' : `talk-${topic.id}`" @click="pick(topic)">
                {{ label(topic) }}<span v-if="seen(topic)"> ✓</span>
            </button>
            <button class="bye brass-button secondary" data-test="talk-bye" @click="bye">{{ t('talk.bye') }}</button>
        </div>
    </div>
</template>

<style scoped>
.box { display: flex; flex-direction: column; gap: var(--ui-space-12); width: 720px; max-height: 960px; overflow-y: auto; padding: var(--ui-space-32) var(--ui-space-48) var(--ui-space-48); }
.title { margin-bottom: var(--ui-space-12); text-align: center; font-size: 36px; font-weight: 700; color: var(--ui-gold); }
button { flex: 0 0 auto; width: 100%; font-size: max(31px, calc(var(--min-touch) / 4)); padding-inline: var(--ui-space-32); text-align: center; text-wrap: balance; }
.bye { margin-top: var(--ui-space-12); }
.bye::after { content: ''; position: absolute; left: 10%; right: 10%; top: calc(-1 * var(--ui-space-12)); border-top: 1px solid #c8985266; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .box { width: min(1300px, 100%); padding: 24px 32px; max-height: 100%; }
    .title { font-size: var(--mobile-title); }
}
</style>
