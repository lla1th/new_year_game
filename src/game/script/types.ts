import type { LevelMap } from '../map/parseTiledMap';
import type { BanterDef, ExitTarget, ScreenGame } from '../scene/types';
import type { ResolvedObject } from '../scene/highlight';
import type { GameStateModel } from '../../state/GameStateModel';
import type { ClueId, FlagId, ItemId, LevelId, MoodId, NoteId, PartId, PuzzleId, SpeakerId } from '../data/types';

export type Step =
    | { say: SpeakerId; key: string; mood?: MoodId } | { dialog: string }
    | { giveItem: ItemId } | { removeItem: ItemId } | { givePart: PartId } | { removePart: PartId }
    | { setFlag: FlagId } | { clearFlag: FlagId } | { anim: string }
    | { sfx: string; pan?: -1 | 0 | 1 }       // pan: стереопанорама (лес: откуда мяукает)
    | { giveClue: ClueId }                   // улика в Блокнот (повторная не считается прогрессом)
    | { note: NoteId }                       // записка «М.» падает с неба; шаг ждёт, пока её закроют
    | { walkTo: string }                     // point name from the `points` layer
    | { openPuzzle: PuzzleId; onSolved?: Step[] }   // onSolved runs only if the screen was solved
    | { goto: { level: LevelId; screen?: string } }
    | { cutscene: string } | { wait: number } | { checkpoint: true }
    | { openTalk: string }                   // меню разговоров, id из talks.json
    | { notebookArrive: true }               // журнал «улетает» на кнопку 📓; шаг ждёт конца анимации
    | { chooseName: true }                   // экран выбора имени шпица (L01)
    | { run: (g: ScreenGame) => Promise<void>; leaves?: boolean | ((state: GameStateModel) => boolean) }   // действие-функция объекта сцены; leaves — ведёт на другой экран
    | { ifFlag: FlagId; then: Step[]; else?: Step[] }
    | { ifClue: ClueId; then: Step[]; else?: Step[] }
    | { ifNote: NoteId; then: Step[]; else?: Step[] }
    | { ifItem: ItemId; then: Step[]; else?: Step[] }
    | { ifCount: ItemId; atLeast: number; then: Step[]; else?: Step[] }   // по числу одинаковых предметов (лампочки)
    | { ifSpitzName: 1 | 2; then: Step[]; else?: Step[] };   // по выбранному имени шпица

export interface HotspotScript {
    hotspot: string;
    exitTarget?: (state: GameStateModel) => ExitTarget;
    onInspect?: Step[];                       // default: say ksyusha `<lvl>.<hotspot>.inspect` (lvl = 'l01'…)
    onUse?: Step[];                           // default = onInspect
    onItem?: Partial<Record<ItemId, Step[]>>; // no entry → say ksyusha common.wrongItem.* (random)
    when?: FlagId; unless?: FlagId;           // variants of one hotspot by flags; first match wins
}
export interface Goal {
    flag: FlagId;
    hintKeys: [string, string, string];
    contextualHint?: (hasFlag: (flag: FlagId) => boolean) => string | undefined;
}
export interface ScreenScript { map: string /* path to the Tiled JSON, или `inline:…` для defineScreen */; /** Готовая карта экрана нового формата (вместо JSON). */ mapData?: LevelMap; /** Объекты экрана для подсветки (формат defineScreen). */ objects?: Record<string, ResolvedObject>; hotspots: HotspotScript[]; onEnter?: Step[]; banter?: BanterDef[]; illustration?: boolean }
export interface LevelScript { levelId: LevelId; screens: Record<string, ScreenScript>; firstScreen: string }
