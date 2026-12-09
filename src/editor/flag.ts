/** Редактор объектов сцены: только `npm run dev` и адрес с `?edit=1`. В сборке всегда false (код редактора отбрасывается). */
export const isEditorMode = (): boolean =>
    import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('edit') === '1';
