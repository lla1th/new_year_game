<script setup lang="ts">
import { getGameData } from '../game/data/gameData';

// Каждая реплика монтируется с собственным ключом. У рассказчика нет имени перед текстом.
const props = defineProps<{ textKey: string }>();
const text = getGameData()!.texts.t(props.textKey);
const speech = /^([^:]+):\s*«(.+)»(.*)$/.exec(text);
const portraits: Record<string, string> = {
    'fair.carousel.ride.1.1': 'ksyusha', 'fair.carousel.ride.1.2': 'spitz',
    'fair.carousel.ride.2.1': 'spitz', 'fair.carousel.ride.2.2': 'ksyusha',
    'fair.carousel.ride.3.1': 'ksyusha', 'fair.carousel.ride.3.2': 'spitz',
    'fair.show.2': 'ghost', 'fair.show.3': 'ksyusha', 'fair.show.4': 'ghost', 'fair.show.5': 'moroz',
};
const portrait = portraits[props.textKey] ?? 'child';
</script>

<template>
    <div class="caption" :class="portrait" role="status" data-test="fair-caption">
        <div class="medallion" aria-hidden="true"></div>
        <div v-if="speech" class="name">{{ speech[1] }}</div>
        <div class="line">{{ speech ? speech[2] + speech[3] : text }}</div>
        <span class="star" aria-hidden="true">✦</span>
    </div>
</template>

<style scoped>
.caption {
    --velvet: #802333;
    --face: url('/assets/img/characters/fair_puppet_child.webp');
    --size: 1200px;
    --offset: -17px 9px;
    position: absolute; top: 65px; left: 50%; transform: translateX(-50%);
    pointer-events: none; width: max-content; max-width: 1330px; min-height: 144px;
    display: flex; align-items: center; box-sizing: border-box;
    padding: 28px 72px 22px 145px;
    border-radius: 80px 38px 38px 80px; border: 5px solid #ffdc8c;
    background: var(--ui-page-fill);
    box-shadow: inset 0 0 0 7px var(--velvet), inset 0 0 0 10px #dca855,
        inset 0 0 32px #a95f2160, 0 0 0 3px #50251a, 0 9px 16px #160e24aa;
}
.line { color: var(--ui-ink); font: 600 41px/1.2 var(--ui-font); text-wrap: balance; }
.name {
    position: absolute; left: 136px; top: -36px; padding: 1px 32px 4px;
    color: var(--ui-cream); font: 700 34px/1.2 var(--ui-font);
    background: linear-gradient(#ffffff19, #18031244), var(--velvet);
    border: 4px solid #ffda84; border-radius: 40px; box-shadow: 0 0 0 3px #592820, 0 4px 6px #60320f60;
}
.name::before, .name::after { content: '✦'; margin: 0 12px; font-size: 24px; color: #ffda84; }
.star { position: absolute; right: 27px; color: var(--velvet); font-size: 40px; }
.medallion {
    position: absolute; left: -48px; box-sizing: content-box; width: 156px; height: 156px; border-radius: 50%;
    background: var(--face) var(--offset) / var(--size) auto no-repeat, radial-gradient(#ffca62, var(--velvet));
    border: 6px solid #ffdb86; box-shadow: 0 0 0 4px #69311d, 0 5px 10px #32101c80;
}
.ksyusha { --face: url('/assets/img/portraits/portrait_ksyusha.png'); --size: 178px; --offset: -18px 4px; }
.spitz { --face: url('/assets/img/portraits/portrait_spitz.png'); --size: 158px; --offset: -3px 4px; --velvet: #245c68; }
/* У кукол в медальон попадает верх первого кадра. У Деда Мороза в ряду пять кадров, у остальных шесть. */
.ghost { --face: url('/assets/img/characters/fair_puppet_ghost.webp'); --size: 1692px; --offset: -69px 0; --velvet: #543c72; }
.moroz { --face: url('/assets/img/characters/fair_puppet_moroz.webp'); --size: 1100px; --offset: -30px 7px; --velvet: #244776; }
</style>
