/** Район города Полночье (в коде исторически «уровень»). Порядок — порядок открытия (`docs/WORLD_MAP.md` §2). */
export type LevelId = 'HOME' | 'CHAPEL' | 'SQUARE' | 'FAIR' | 'FACTORY' | 'STATION' | 'FOREST' | 'CAVE';
export const DISTRICT_ORDER: readonly LevelId[] = ['HOME', 'CHAPEL', 'SQUARE', 'FAIR', 'FACTORY', 'STATION', 'FOREST', 'CAVE'];

export type ItemId =
  | 'ITEM_TANGERINE' | 'ITEM_SAUSAGE' | 'ITEM_LOUPE' | 'ITEM_CORK' | 'ITEM_BULB' | 'ITEM_SHOVEL' | 'ITEM_HOOK'
  | 'ITEM_COCOA' | 'ITEM_SLEIGH_KEY' | 'ITEM_WHEEL' | 'ITEM_VALVE' | 'ITEM_STORAGE_KEY' | 'ITEM_TURNSTILE_KEY' | 'ITEM_STAR';

export const ALL_ITEM_IDS: readonly ItemId[] = [
  'ITEM_TANGERINE', 'ITEM_SAUSAGE', 'ITEM_LOUPE', 'ITEM_CORK', 'ITEM_BULB', 'ITEM_SHOVEL', 'ITEM_HOOK',
  'ITEM_COCOA', 'ITEM_SLEIGH_KEY', 'ITEM_WHEEL', 'ITEM_VALVE', 'ITEM_STORAGE_KEY', 'ITEM_TURNSTILE_KEY', 'ITEM_STAR',
];
/** Предметы, которые лежат в одной ячейке со счётчиком («Лампочка 2/3»). */
export const STACKABLE_ITEMS: readonly ItemId[] = ['ITEM_BULB'];

/** Главные улики У0–У6 (`docs/CASE_FILE.md` §6). Улики экспресса добавит план 3. */
export type ClueId = 'CLUE_CAT_HAT' | 'CLUE_FUR' | 'CLUE_COSTUME_TAG' | 'CLUE_PAWS' | 'CLUE_SVETA' | 'CLUE_TWO_SPIRITS' | 'CLUE_CAGE';
export const ALL_CLUE_IDS: readonly ClueId[] = ['CLUE_CAT_HAT', 'CLUE_FUR', 'CLUE_COSTUME_TAG', 'CLUE_PAWS', 'CLUE_SVETA', 'CLUE_TWO_SPIRITS', 'CLUE_CAGE'];

/** Записки «М.» (`docs/CASE_FILE.md` §8). */
export type NoteId = 'NOTE_M1' | 'NOTE_M2' | 'NOTE_M3' | 'NOTE_M4' | 'NOTE_M5';
export const ALL_NOTE_IDS: readonly NoteId[] = ['NOTE_M1', 'NOTE_M2', 'NOTE_M3', 'NOTE_M4', 'NOTE_M5'];

export type PartId = 'PART_SPRING' | 'PART_GEAR' | 'PART_HANDS';

export const FLAG_IDS = [
  'HOME_SPITZ_FREED', 'HOME_NAME_CHOSEN', 'HOME_LEFT', 'CHAPEL_BRIEFED', 'SQUARE_REACHED',
  'FAIR_LIT', 'SLEIGH_MOVED', 'FACTORY_DONE', 'EXPRESS_SOLVED', 'SVETA_THAWED', 'SQUARE_STAR_LIT', 'CAGE_DONE', 'DEDUCED',
  'GATES_OPEN', 'CAVE_FOUND', 'CAVE_DONE', 'MIDNIGHT',
  // план 2: ярмарка и фабрика
  'FAIR_SNOWMAN_NOSE', 'FAIR_SHED_DUG', 'FAIR_HOOK_TAKEN', 'FAIR_SPARE_BULB_TAKEN', 'FAIR_BLESK_HUNG', 'FAIR_BULBS_IN',
  'FACTORY_PRYANYA_HEARD', 'FACTORY_RECONCILED', 'FACTORY_VALVE_ON', 'FACTORY_SACKS_DONE', 'FACTORY_SACKS_HELP', 'FACTORY_HINT_NOTED', 'FACTORY_STORAGE_OPEN',
  'GAME_COMPLETED',
] as const;
export type FlagId = typeof FLAG_IDS[number];

/** Приближённые экраны (головоломки и крупные планы). Регистрируются планами 2–4. */
export type PuzzleId = 'fridge' | 'P-GEN' | 'P-SACKS';

export type SpeakerId = 'ksyusha' | 'spitz' | 'snail' | 'vasilisa' | 'nika' | 'lekha' | 'sveta' | 'snowman' | 'owl'
  | 'tik' | 'tak' | 'pendulum' | 'vendor' | 'ball' | 'penguin' | 'crow' | 'konditer' | 'pryanya' | 'marmeladych'
  | 'bryuzgin' | 'samovarova' | 'fifa' | 'peacock' | 'plombir' | 'ledenchik' | 'walrus';
/** Реакция говорящего: определяет, какой портрет показать (characters.json → moods). Нет реакции = обычный портрет. */
export const MOOD_IDS = ['happy', 'sad', 'angry', 'surprised', 'scared', 'thinking', 'smug', 'embarrassed'] as const;
export type MoodId = typeof MOOD_IDS[number];
export type Facing = 'dr' | 'dl' | 'ur' | 'ul';
export type CursorKind = 'default' | 'hand' | 'eye' | 'gear' | 'talk' | 'exit';

export const GAME_WIDTH = 1920;
export const GAME_HEIGHT = 1080;
export const INVENTORY_SIZE = 6;
