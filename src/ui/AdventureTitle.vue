<script setup lang="ts">
defineProps<{ series: string; episodePrefix: string; episodeName: string; artwork: string }>();
</script>

<template>
    <h1 class="adventure-title" :aria-label="`${series}. ${episodePrefix}: ${episodeName}`" data-test="adventure-title">
        <img :src="artwork" alt="" width="1774" height="887" draggable="false" />
        <span class="title-text">{{ series }}. {{ episodePrefix }}: {{ episodeName }}</span>
    </h1>
</template>

<style scoped>
.adventure-title {
    position: relative; flex: none; display: grid; place-items: center;
    width: 1400px; max-width: 100%; height: 575px; margin: 0;
    filter: drop-shadow(0 10px 12px #080d2499);
}
.adventure-title img {
    display: block; width: 100%; height: 100%; min-height: 0;
    object-fit: contain; pointer-events: none; user-select: none;
}
.title-text {
    position: absolute; width: 1px; height: 1px; margin: -1px;
    padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
}
@media (orientation: landscape) and (max-height: 560px) {
    .adventure-title { height: 525px; }
}
</style>
