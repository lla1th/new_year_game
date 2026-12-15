/// <reference types="vite/client" />

interface ImportMetaEnv {
    /** Момент выхода игры (ISO 8601 с поясом, напр. 2026-12-31T23:00:00+03:00). Пусто — без таймера. */
    readonly VITE_RELEASE_AT?: string;
    /** Ключ для `?preview=<ключ>`: открывает игру до срока (запоминается в браузере). */
    readonly VITE_RELEASE_PREVIEW_KEY?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
