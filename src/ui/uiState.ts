import { reactive } from 'vue';
import type { PuzzleId } from '../game/data/types';
import type { SceneCursor } from '../events';
import { loadSettings, type Settings } from '../state/SaveService';

export type Screen = 'loading' | 'error' | 'menu' | 'game' | 'arcade';

/** UI-only state shared by Vue components (not saved with the game). */
export const uiState = reactive({
    screen: 'loading' as Screen,
    clueCloseup: false,       // находка показана крупно: реплика уходит вниз экрана
    dialogActive: false,      // a line or dialog is shown: inventory dimmed, hint button ignored
    paused: false,
    portrait: false,          // телефон вертикально: поверх игры «Поверните телефон»
    settings: loadSettings() as Settings,
    cursor: 'default' as SceneCursor,
    checkpointVisible: false,
    activePuzzle: null as PuzzleId | null,
    get puzzleOpen(): boolean { return this.activePuzzle !== null; },
    talkId: null as string | null,   // открыто меню разговоров с этим персонажем
    nameOpen: false,          // экран выбора имени шпица
    puzzleTakesItems: false,
    ending: null as null | 'card' | 'credits' | 'post',
    notebookOpen: false,
    mapOpen: false,
    notebookNew: false,       // точка «новое» на кнопке Блокнота
    playAs: 'ksyusha' as 'ksyusha' | 'spitz',   // эпизод за шпица в Часовне: вместо инвентаря — «Гав!»
});

/** These windows take priority over non-interactive achievement notifications. */
export function blocksAchievementToast (state: Pick<typeof uiState, 'dialogActive' | 'paused' | 'notebookOpen' | 'mapOpen' | 'puzzleOpen' | 'nameOpen' | 'talkId'>): boolean {
    return state.dialogActive || state.paused || state.notebookOpen || state.mapOpen || state.puzzleOpen || state.nameOpen || !!state.talkId;
}

/** Закрывает игровые окна поверх сцены (карта, Блокнот): при выходе в меню и новом старте они не должны «переезжать». */
export function closeGameOverlays (): void {
    uiState.mapOpen = false;
    uiState.notebookOpen = false;
    uiState.notebookNew = false;
    uiState.playAs = 'ksyusha';
}
