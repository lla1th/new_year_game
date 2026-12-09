/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { editorPlugin } from './tools/editor/vitePlugin.ts';

export default defineConfig({
    base: '/new_year_game/',
    plugins: [vue(), editorPlugin()],   // редактор объектов сцены: только dev-сервер (apply: 'serve')
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    server: {
        port: 8080,
    },
    test: {
        include: ['tests/**/*.test.ts'],
    },
});
