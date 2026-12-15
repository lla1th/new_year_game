/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { editorPlugin } from './tools/editor/vitePlugin.ts';
import { preloadPlugin } from './tools/preload/vitePlugin.ts';

export default defineConfig({
    // Для GitHub Pages — подпуть репозитория; для своего сервера CI задаёт VITE_BASE=/ (см. docs/DEPLOY.md)
    base: process.env.VITE_BASE ?? '/new_year_game/',
    plugins: [vue(), editorPlugin(), preloadPlugin()],   // редактор объектов сцены: только dev-сервер (apply: 'serve')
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
