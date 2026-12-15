/// <reference types="vite/client" />

declare module 'virtual:preload-files' {
    /** Файлы `public/` для докачки при запуске (tools/preload/vitePlugin.ts). */
    const files: { path: string; size: number }[];
    export default files;
}
