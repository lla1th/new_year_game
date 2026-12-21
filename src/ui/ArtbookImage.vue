<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { ArtbookPicture } from '../game/artbook';
import { mobileAssets } from '../game/assets/mobile';

const props = defineProps<{ picture: ArtbookPicture; fullResolution?: boolean }>();
const canvas = ref<HTMLCanvasElement | null>(null);
const source = ref<HTMLImageElement | null>(null);
const failed = ref(false);
const url = computed(() => {
    const path = `img/${props.picture.image}`;
    // Координаты кадров относятся к оригинальному атласу, а не мобильной копии.
    const copy = props.picture.frame || props.fullResolution ? undefined : mobileAssets()?.pictures[path];
    return `${import.meta.env.BASE_URL}assets/${copy?.path ?? path}`;
});

/** Показываем ровно один готовый игровой кадр. Прозрачные поля не являются частью персонажа. */
function draw () {
    const image = source.value;
    const target = canvas.value;
    const f = props.picture.frame;
    if (!image?.complete || !image.naturalWidth || !target || !f) return;
    if (f.x + f.width > image.naturalWidth || f.y + f.height > image.naturalHeight) { failed.value = true; return; }
    target.width = f.width;
    target.height = f.height;
    const context = target.getContext('2d');
    if (!context) { failed.value = true; return; }
    context.drawImage(image, f.x, f.y, f.width, f.height, 0, 0, f.width, f.height);
    // У некоторых небольших героев кадр содержит большое прозрачное поле. Убираем только его,
    // сохраняя все непрозрачные пиксели и небольшой запас вокруг полного силуэта.
    try {
        const pixels = context.getImageData(0, 0, f.width, f.height).data;
        let left = f.width, right = -1, top = f.height, bottom = -1;
        for (let y = 0; y < f.height; y++) {
            for (let x = 0; x < f.width; x++) {
                if (!pixels[(y * f.width + x) * 4 + 3]) continue;
                left = Math.min(left, x); right = Math.max(right, x);
                top = Math.min(top, y); bottom = Math.max(bottom, y);
            }
        }
        if (right < left || bottom < top) { failed.value = true; return; }
        left = Math.max(0, left - 4); top = Math.max(0, top - 4);
        right = Math.min(f.width - 1, right + 4); bottom = Math.min(f.height - 1, bottom + 4);
        const width = right - left + 1, height = bottom - top + 1;
        if (width === f.width && height === f.height) return;
        target.width = width; target.height = height;
        context.drawImage(image, f.x + left, f.y + top, width, height, 0, 0, width, height);
    } catch { /* Если чтение альфа-канала недоступно, остаётся полный кадр без обрезки. */ }
}

onMounted(draw);
</script>

<template>
    <span class="artbook-image">
        <template v-if="picture.frame">
            <img ref="source" class="frame-source" :src="url" alt="" aria-hidden="true" @load="draw" @error="failed = true" />
            <canvas v-if="!failed" ref="canvas" :width="picture.frame.width" :height="picture.frame.height" role="img" :aria-label="picture.caption" />
            <span v-else class="image-error">Иллюстрация недоступна</span>
        </template>
        <img v-else :src="url" :alt="picture.caption" draggable="false" />
    </span>
</template>

<style scoped>
.artbook-image { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; min-width: 0; min-height: 0; box-sizing: border-box; }
.artbook-image > img, .artbook-image > canvas { display: block; width: 100%; height: 100%; object-fit: contain; }
.artbook-image > .frame-source { display: none; }
.image-error { text-align: center; color: #805a48; padding: 12px; font-size: 24px; }
</style>
