<script setup lang="ts">
import { ref } from 'vue';

/** Круглый латунный крестик: один на все окна. Место в окне задаёт класс `corner` (theme.css). */
defineProps<{ label: string }>();
const button = ref<HTMLButtonElement | null>(null);
defineExpose({ focus: (options?: FocusOptions) => button.value?.focus(options) });
</script>

<template>
    <button ref="button" type="button" class="brass-button round close-button" :aria-label="label">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18" /></svg>
    </button>
</template>
