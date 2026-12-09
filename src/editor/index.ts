import { bus } from '../events';
import type { FlagId, LevelId } from '../game/data/types';
import { currentLevelScene, startLevel } from '../game/controller';
import { getScreenDef } from '../game/scene/registry';
import { gameState } from '../state/gameState';
import { uiState } from '../ui/uiState';
import { Editor } from './Editor';
import { mountPanel } from './panel';

const FLAGS_KEY = 'editor.flags';

/** Запуск редактора `?edit=1[&level=SQUARE&screen=square]`: открывает экран без скриптов и вешает панель. Только dev. */
export async function startEditor (): Promise<void> {
    const q = new URLSearchParams(location.search);
    const level = (q.get('level') ?? 'SQUARE') as LevelId;
    const screen = q.get('screen') ?? 'square';
    gameState.reset();
    for (const f of JSON.parse(sessionStorage.getItem(FLAGS_KEY) ?? '[]') as FlagId[]) gameState.setFlag(f);
    uiState.screen = 'game';
    const ready = new Promise<void>(resolve => { const off = bus.on('scene:ready', () => { off(); resolve(); }); });
    startLevel(level, screen);
    await ready;
    const scene = currentLevelScene();
    const def = getScreenDef(level, screen);
    if (!scene || !def) {
        alert(`Экран ${level}/${screen} ещё не переведён на формат объектов сцены (src/scenes/…).`);
        return;
    }
    const editor = new Editor(scene, def);
    const persist = editor.setFlag.bind(editor);
    editor.setFlag = (flag, on) => {
        persist(flag, on);
        sessionStorage.setItem(FLAGS_KEY, JSON.stringify(editor.previewFlags().filter(f => editor.has(f))));
    };
    mountPanel(editor);
    (window as unknown as { __editor?: Editor }).__editor = editor;   // для проверок и отладки
}
