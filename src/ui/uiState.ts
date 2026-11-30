import { reactive } from 'vue';
import { loadSettings, type Settings } from '../state/SaveService';

export type Screen = 'loading' | 'error' | 'menu' | 'game';

/** UI-only state shared by Vue components (not saved with the game). */
export const uiState = reactive({
    screen: 'loading' as Screen,
    dialogActive: false,      // a line or dialog is shown: inventory dimmed, hint button ignored
    paused: false,
    settings: loadSettings() as Settings,
    cursor: 'default' as string,
    checkpointVisible: false,
    puzzleOpen: false,
    talkId: null as string | null,   // открыто меню разговоров с этим персонажем
    nameOpen: false,          // экран выбора имени шпица
    puzzleTakesItems: false,
    ending: null as null | 'card' | 'credits',
    notebookOpen: false,
    mapOpen: false,
    notebookNew: false,       // точка «новое» на кнопке Блокнота
    playAs: 'ksyusha' as 'ksyusha' | 'spitz',   // эпизод за шпица в Часовне: вместо инвентаря — «Гав!»
    spitzCanReset: false,     // в эпизоде за шпица видна кнопка «Сначала»
});

/** Закрывает игровые окна поверх сцены (карта, Блокнот): при выходе в меню и новом старте они не должны «переезжать». */
export function closeGameOverlays (): void {
    uiState.mapOpen = false;
    uiState.notebookOpen = false;
    uiState.notebookNew = false;
    uiState.playAs = 'ksyusha';
    uiState.spitzCanReset = false;
}
