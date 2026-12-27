import type { ClueId, CursorKind, ItemId, LevelId, MoodId, NoteId, PartId, PuzzleId, SpeakerId } from './game/data/types';

export type SceneCursor = CursorKind | 'exit-left';

export type GameEvents = {
    'say': { speaker: SpeakerId; textKey: string; mood?: MoodId; onDone: () => void };
    'dialog:start': { dialogId: string };
    'dialog:end': { dialogId: string };
    'dialog:line': { speaker: SpeakerId; textKey: string } | null;
    'item:drop': { itemId: ItemId; x: number; y: number };     // game coordinates 1920×1080
    'item:combine': { a: ItemId; b: ItemId };
    'item:arrive': { itemId: ItemId };
    'hint:request': void;
    'highlight:all': void;
    'puzzle:highlight': void;
    'cursor': { kind: SceneCursor };
    'scene:ready': { levelId: LevelId; screenId: string | null };
    'l01:intro': { active: boolean };
    'fair:closeup': { active: boolean };
    'fair:caption': string | null;
    'fair:skip': void;
    'puzzle:open': { puzzleId: PuzzleId };
    'puzzle:close': { puzzleId: PuzzleId; solved: boolean };
    'checkpoint': void;
    'ending:card': void;           // M3
    'ending:credits': void;        // M3
    'loading': { progress: number | null };   // level loading 0..1; null = done (loading screen)
    'name:open': void;                        // показать выбор имени шпица (Phaser → Vue)
    'name:pick': { option: 1 | 2 | 3 };       // игрок нажал кнопку имени (Vue → Phaser)
    'name:done': { option: 1 | 2 };           // имя выбрано, экран закрыть
    'talk:open': { talkId: string };          // показать меню разговоров (Phaser → Vue)
    'talk:close': { hint?: boolean; evidence?: boolean };         // меню закрыто, игрок может попросить подсказку
    'part:drop': { partId: PartId; x: number; y: number };   // a Clock part dropped from the indicator (game coordinates)
    'note:show': { noteId: NoteId };          // записка «М.» падает (Phaser → Vue)
    'note:closed': void;                      // игрок закрыл записку (Vue → Phaser)
    'spitz:mode': { on: boolean; canReset: boolean };   // эпизод за шпица включён/выключен (Phaser → Vue)
    'spitz:bark': void;                       // кнопка «Гав!» (Vue → Phaser)
    'notebook:arrive': void;                  // журнал летит на кнопку 📓 (Phaser → Vue)
    'notebook:arrived': void;                 // анимация закончилась (Vue → Phaser)
    'item:dragging': { on: boolean };         // игрок тащит предмет из инвентаря: ходячие жители замирают (Vue → Phaser)
    'item:hover': { x: number; y: number } | null;   // тащимый предмет над сценой (экранные координаты 1920×1080) — подсветить цель
    'clue:new': { clueId: ClueId };           // новая улика в Блокноте
    'map:travel': { level: LevelId; screen?: string };         // карта города: перейти в район (Vue → Phaser)
    'video:cover': { active: boolean };      // скрыть игру от начала затухания до готовности следующей сцены
    'video:play': { id: string };             // показать ролик public/assets/video/<id>.mp4 (Phaser → Vue)
    'video:done': void;                       // ролик досмотрен, пропущен или не загрузился (Vue → Phaser)
    'video:stop': void;                       // сцена прервала ролик (Phaser → Vue)
};

type Listener<P> = (p: P) => void;

export class TypedEmitter<E extends Record<string, unknown>> {
    private listeners: { [K in keyof E]?: Listener<E[K]>[] } = {};

    /** Returns an unsubscribe function. */
    on<K extends keyof E>(k: K, fn: (p: E[K]) => void): () => void {
        (this.listeners[k] ??= []).push(fn);
        return () => this.off(k, fn);
    }

    off<K extends keyof E>(k: K, fn: (p: E[K]) => void): void {
        const list = this.listeners[k];
        if (!list) return;
        const i = list.indexOf(fn);
        if (i >= 0) list.splice(i, 1);
    }

    emit<K extends keyof E>(k: K, ...p: E[K] extends void ? [] : [E[K]]): void {
        const list = this.listeners[k];
        if (!list) return;
        for (const fn of [...list]) fn(p[0] as E[K]);
    }
}

export const bus = new TypedEmitter<GameEvents>();
