import type { ClueId, FlagId, ItemId, LevelId, NoteId, PartId } from './data/types';
import type { GameStateModel } from '../state/GameStateModel';

/**
 * Этапы прохождения для debug-панели (`?debug=1`): прыжок в начало любого этапа с тем состоянием, какое было бы
 * у игрока, прошедшего всё до него (`docs/QUESTS.md` §2). Каждый этап — набор «что добавилось к предыдущему»;
 * предметы и детали задаются целиком (что лежит в инвентаре на старте этапа).
 */
export interface DebugStage {
    id: string;
    label: string;
    level: LevelId;
    screen?: string;
    /** Флаги, добавленные к флагам предыдущих этапов. */
    flags?: FlagId[];
    clues?: ClueId[];
    notes?: NoteId[];
    /** Инвентарь на старте этапа (не накапливается). */
    items?: ItemId[];
    parts?: PartId[];
}

const FACTORY_ALL: FlagId[] = [
    'FACTORY_INTRO', 'FACTORY_PRYANYA_FOUND', 'FACTORY_MARM_COCOA', 'FACTORY_STORAGE_OPEN', 'FACTORY_SACKS_DONE',
    'FACTORY_ORDERS_DONE', 'FACTORY_PRYANYA_HEARD', 'FACTORY_RECONCILED', 'FACTORY_VALVE_ON', 'FACTORY_DONE',
    'SQUARE_GIFT_BELL_GONE', 'FAIR_GIFT_STAR_GONE', 'FACTORY_GIFT_WHEEL_GONE', 'FAIR_GIFT_HAT_GONE',
    'FACTORY_SLEIGH_DEPARTED', 'FACTORY_PRYANYA_RODE',
];

export const DEBUG_STAGES: readonly DebugStage[] = [
    { id: 'prologue', label: 'Пролог: квартира', level: 'HOME' },
    { id: 'chapel', label: 'Акт 1: Часовня, Улитка', level: 'CHAPEL', screen: 'chapel',
        flags: ['HOME_SPITZ_FREED', 'HOME_NAME_CHOSEN', 'HOME_NOTEBOOK_GOT', 'HOME_LEFT'] },
    { id: 'tower', label: 'Акт 1: башня, шкафчик (P-GEARS)', level: 'CHAPEL', screen: 'tower',
        flags: ['CHAPEL_BRIEFED', 'NOTEBOOK_TUTORIAL_SEEN'], clues: ['CLUE_CAT_HAT'] },
    { id: 'square', label: 'Акт 2: площадь, первый приход', level: 'SQUARE', screen: 'square',
        flags: ['TOWER_CABINET_OPEN', 'TOWER_LOUPE_GOT'] },
    { id: 'bar', label: 'Акт 2: бар «Без пяти», тосты за пробку', level: 'SQUARE', screen: 'bar',
        flags: ['SQUARE_REACHED'], notes: ['NOTE_M1'] },
    { id: 'fair', label: 'Акт 2: ярмарка, лампочки', level: 'FAIR',
        flags: ['SQUARE_BAR_COASTER', 'SQUARE_BAR_HEARD', 'SQUARE_BAR_TOASTED', 'SQUARE_BAR_DUEL_WON', 'FAIR_SNOWMAN_NOSE'], items: ['ITEM_BULB', 'ITEM_SHOVEL'] },
    { id: 'generator', label: 'Акт 2: генератор (P-GEN)', level: 'FAIR', screen: 'backyard',
        flags: ['FAIR_SHED_DUG', 'FAIR_DRIFT_BULB', 'FAIR_HOOK_TAKEN', 'FAIR_BLESK_HUNG'], clues: ['CLUE_COSTUME_TAG'],
        items: ['ITEM_BULB', 'ITEM_BULB', 'ITEM_BULB'] },
    { id: 'sleigh', label: 'Акт 2→3: отогнать сани Ники', level: 'SQUARE', screen: 'square',
        flags: ['FAIR_BULBS_IN', 'FAIR_LIT'], clues: ['CLUE_FUR'], items: ['ITEM_COCOA', 'ITEM_SLEIGH_KEY'] },
    { id: 'factory', label: 'Акт 3: пряничная фабрика', level: 'FACTORY', screen: 'yard',
        flags: ['SLEIGH_MOVED'], items: ['ITEM_COCOA'] },
    { id: 'station', label: 'Акт 4: вокзал, турникет', level: 'STATION', screen: 'platform',
        flags: FACTORY_ALL, clues: ['CLUE_PAWS'], items: ['ITEM_COCOA', 'ITEM_TRAIN_TICKET'] },
    { id: 'express', label: 'Акт 4: экспресс, расследование', level: 'STATION', screen: 'platform',
        flags: ['STATION_TURNSTILE_OPEN'], items: ['ITEM_COCOA'] },
    { id: 'express_star', label: 'Акт 4: после вердикта — Фифа и звезда', level: 'STATION', screen: 'dining',
        flags: ['EXPRESS_ENTERED', 'EXPRESS_BOARD_BRIEFED', 'EXP_DOOR_PEACOCK', 'EXP_DOOR_PLOMBIR', 'EXP_DOOR_FIFA', 'EXP_CANE_TAKEN', 'EXP_FEATHER_TAKEN',
            'EXP_ICICLE_TAKEN', 'EXP_BUCKET_TAKEN', 'EXP_GROMOV_OPEN', 'EXP_GROMOV_BOOK', 'EXP_GROMOV_LEFT', 'EXP_GROMOV_LIST', 'EXP_GROMOV_FOIL', 'EXPRESS_VERDICT', 'EXPRESS_VERDICT_EXPLAINED', 'EXPRESS_BODY_MOVED', 'EXPRESS_BRYUZGIN_THAWED'],
        clues: ['CLUE_TWO_SPIRITS'], items: ['ITEM_COCOA'] },
    { id: 'star', label: 'Акт 5: звезда для Светы', level: 'SQUARE', screen: 'tree',
        flags: ['EXPRESS_FIFA_STOOD', 'EXPRESS_SOLVED'], items: ['ITEM_COCOA', 'ITEM_STAR'] },
    { id: 'cage', label: 'Акт 5: клетка (Улитка → игра за шпица)', level: 'CHAPEL', screen: 'chapel',
        flags: ['SVETA_THAWED', 'SQUARE_STAR_LIT'], clues: ['CLUE_SVETA'], items: ['ITEM_COCOA'] },
    { id: 'gate', label: 'Акт 5: ворота, Сова', level: 'SQUARE', screen: 'gate',
        flags: ['CHAPEL_CAGED', 'CHAPEL_CAGE_INTRO_SEEN', 'CAGE_DONE', 'DEDUCED'], clues: ['CLUE_CAGE'], items: ['ITEM_COCOA'] },
    { id: 'forest', label: 'Акт 6: лес, три развилки', level: 'FOREST', screen: 'path',
        flags: ['GATES_OPEN'], items: ['ITEM_COCOA'] },
    { id: 'cave', label: 'Акт 6: пещера, Василиса', level: 'CAVE',
        flags: ['FOREST_HEARD', 'FOREST_FORK_1', 'FOREST_FORK_2', 'CAVE_FOUND'], notes: ['NOTE_M4'], items: ['ITEM_COCOA'] },
    { id: 'midnight', label: 'Финал: механизм Часов в башне', level: 'CHAPEL', screen: 'tower',
        flags: ['CAVE_DONE'], items: ['ITEM_COCOA'], parts: ['PART_SPRING', 'PART_GEAR', 'PART_HANDS'] },
    { id: 'finale', label: 'Финал: праздник на площади', level: 'SQUARE', screen: 'tree',
        flags: ['MIDNIGHT'], items: ['ITEM_COCOA'], parts: [] },
];

/** Сбросить состояние и собрать его так, будто пройдены все этапы до `id` (включительно — его стартовые условия). */
export function applyDebugStage(state: GameStateModel, id: string): DebugStage {
    const idx = DEBUG_STAGES.findIndex(s => s.id === id);
    if (idx < 0) throw new Error(`Нет этапа ${id}`);
    const completed = state.completed;
    state.reset();
    state.completed = completed;   // пункт «Мини-игры» в меню не пропадает
    let items: ItemId[] = [];
    let parts: PartId[] = [];
    for (const s of DEBUG_STAGES.slice(0, idx + 1)) {
        for (const f of s.flags ?? []) state.setFlag(f);
        for (const c of s.clues ?? []) state.addClue(c);
        for (const n of s.notes ?? []) state.addNote(n);
        if (s.items) items = s.items;
        if (s.parts) parts = s.parts;
    }
    for (const i of items) state.addItem(i);
    for (const p of parts) state.addPart(p);
    const stage = DEBUG_STAGES[idx];
    if (idx > 0) state.spitzName = 1;   // имя шпица выбирается в прологе
    state.levelId = stage.level;
    state.screenId = stage.screen ?? null;
    return stage;
}
