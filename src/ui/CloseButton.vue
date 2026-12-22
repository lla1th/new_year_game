<script setup lang="ts">
import { ref } from 'vue';

/** Круглый латунный крестик: один на все окна. Место в окне задаёт класс `corner` (theme.css). */
defineProps<{ label: string }>();
const icon = `${import.meta.env.BASE_URL}assets/img/ui/ui_icon_close.webp`;
const button = ref<HTMLButtonElement | null>(null);
defineExpose({ focus: (options?: FocusOptions) => button.value?.focus(options) });
</script>

<template>
    <button ref="button" type="button" class="brass-button round close-button" :aria-label="label">
        <img :src="icon" alt="" />
    </button>
</template>
