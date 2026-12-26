/** Район города Полночье (в коде исторически «уровень»). Порядок — порядок открытия (`docs/WORLD_MAP.md` §2). */
export type LevelId = 'HOME' | 'CHAPEL' | 'SQUARE' | 'FAIR' | 'FACTORY' | 'STATION' | 'FOREST' | 'CAVE';
export const DISTRICT_ORDER: readonly LevelId[] = ['HOME', 'CHAPEL', 'SQUARE', 'FAIR', 'FACTORY', 'STATION', 'FOREST', 'CAVE'];

export type ItemId =
  | 'ITEM_TANGERINE' | 'ITEM_SAUSAGE' | 'ITEM_CORK' | 'ITEM_BULB' | 'ITEM_SHOVEL' | 'ITEM_HOOK'
  | 'ITEM_GIFT_BELL' | 'ITEM_GIFT_STAR' | 'ITEM_GIFT_WHEEL' | 'ITEM_GIFT_HAT'
  | 'ITEM_COCOA' | 'ITEM_SLEIGH_KEY' | 'ITEM_VALVE' | 'ITEM_STORAGE_KEY' | 'ITEM_TURNSTILE_KEY' | 'ITEM_TRAIN_TICKET' | 'ITEM_STAR'
  | 'ITEM_BUCKET' | 'ITEM_BUCKET_SNOW' | 'ITEM_BUCKET_WATER' | 'ITEM_PEACOCK_KEY' | 'ITEM_HEATER' | 'ITEM_FEATHER' | 'ITEM_ICICLE' | 'ITEM_CANE' | 'ITEM_CANDY_KEY'
  | 'ITEM_PASSENGER_LIST' | 'ITEM_FOIL' | 'ITEM_LIPSTICK';

export const ALL_ITEM_IDS: readonly ItemId[] = [
  'ITEM_TANGERINE', 'ITEM_SAUSAGE', 'ITEM_CORK', 'ITEM_BULB', 'ITEM_SHOVEL', 'ITEM_HOOK',
  'ITEM_GIFT_BELL', 'ITEM_GIFT_STAR', 'ITEM_GIFT_WHEEL', 'ITEM_GIFT_HAT',
  'ITEM_COCOA', 'ITEM_SLEIGH_KEY', 'ITEM_VALVE', 'ITEM_STORAGE_KEY', 'ITEM_TURNSTILE_KEY', 'ITEM_TRAIN_TICKET', 'ITEM_STAR',
  'ITEM_BUCKET', 'ITEM_BUCKET_SNOW', 'ITEM_BUCKET_WATER', 'ITEM_PEACOCK_KEY', 'ITEM_HEATER', 'ITEM_FEATHER', 'ITEM_ICICLE', 'ITEM_CANE', 'ITEM_CANDY_KEY',
  'ITEM_PASSENGER_LIST', 'ITEM_FOIL', 'ITEM_LIPSTICK',
];
/** Предметы, которые лежат в одной ячейке со счётчиком («Лампочка 2/3»). */
export const STACKABLE_ITEMS: readonly ItemId[] = ['ITEM_BULB'];

/** Главные улики У0–У6 (`docs/CASE_FILE.md` §6) — семь ячеек Блокнота. */
export type MainClueId = 'CLUE_CAT_HAT' | 'CLUE_FUR' | 'CLUE_COSTUME_TAG' | 'CLUE_PAWS' | 'CLUE_SVETA' | 'CLUE_TWO_SPIRITS' | 'CLUE_CAGE';
export const MAIN_CLUE_IDS: readonly MainClueId[] = ['CLUE_CAT_HAT', 'CLUE_FUR', 'CLUE_COSTUME_TAG', 'CLUE_PAWS', 'CLUE_SVETA', 'CLUE_TWO_SPIRITS', 'CLUE_CAGE'];

/** Карточки дела экспресса (`docs/CASE_FILE.md` §5): доказательства, улики против и оправдания. Лежат в Блокноте отдельным разделом. */
export type ExpressClueId = 'CLUE_HOTDOG' | 'CLUE_KETCHUP' | 'CLUE_TEA' | 'CLUE_SNOWFLAKE' | 'CLUE_WATCH_STOPPED'
  | 'CLUE_SALT' | 'CLUE_WATCH_HAT' | 'CLUE_PEACOCK_CRY' | 'CLUE_WET_TRACKS' | 'CLUE_WRAPPER'
  | 'CLUE_EARPLUGS' | 'CLUE_BOOTS' | 'CLUE_CRACKER' | typeof EXPRESS_OBJECT_CLUES[number];
export const EXPRESS_OBJECT_CLUES = [
  'CLUE_STAIN', 'CLUE_NAPKIN', 'CLUE_TEA_ORDER', 'CLUE_WATCH_CASE', 'CLUE_STATION_TIME',
  'CLUE_CRY_STATEMENT', 'CLUE_PEACOCK_PROGRAM', 'CLUE_SANDAL', 'CLUE_SLIPPERS', 'CLUE_SNAPSHOT', 'CLUE_DINNER_TICKET',
] as const;
export const EXPRESS_CLUE_IDS: readonly ExpressClueId[] = ['CLUE_HOTDOG', 'CLUE_KETCHUP', 'CLUE_TEA', 'CLUE_SNOWFLAKE', 'CLUE_WATCH_STOPPED',
  'CLUE_SALT', 'CLUE_WATCH_HAT', 'CLUE_PEACOCK_CRY', 'CLUE_WET_TRACKS', 'CLUE_WRAPPER', 'CLUE_EARPLUGS', 'CLUE_BOOTS', 'CLUE_CRACKER',
  ...EXPRESS_OBJECT_CLUES];

/** Дополнительные улики (не входят в 7 слотов сетки): волос у звезды, шляпная коробка Фифы и две находки в башне. */
export const EXTRA_CLUE_IDS = ['CLUE_STAR_HAIR', 'CLUE_HATBOX', 'CLUE_CAGE_TINSEL', 'CLUE_GAP_FUR'] as const;
export type ClueId = MainClueId | ExpressClueId | typeof EXTRA_CLUE_IDS[number];
export const ALL_CLUE_IDS: readonly ClueId[] = [...MAIN_CLUE_IDS, ...EXPRESS_CLUE_IDS, ...EXTRA_CLUE_IDS];

/** Записки «М.» (`docs/CASE_FILE.md` §8). */
/** М2 — «Не он.», М2F — «Не она.» (записка падает после неверного обвинения в экспрессе). */
export type NoteId = 'NOTE_M1' | 'NOTE_M2' | 'NOTE_M2F' | 'NOTE_M3' | 'NOTE_M4' | 'NOTE_M5';
export const ALL_NOTE_IDS: readonly NoteId[] = ['NOTE_M1', 'NOTE_M2', 'NOTE_M2F', 'NOTE_M3', 'NOTE_M4', 'NOTE_M5'];

export type PartId = 'PART_SPRING' | 'PART_GEAR' | 'PART_HANDS';

export const FLAG_IDS = [
  'HOME_SPITZ_FREED', 'HOME_TANGERINE_EATEN', 'HOME_NAME_CHOSEN', 'HOME_LEFT', 'CHAPEL_BRIEFED', 'SQUARE_REACHED',
  'HOME_NOTEBOOK_GOT', 'TOWER_CABINET_OPEN', 'TOWER_LOUPE_GOT', 'NOTEBOOK_TUTORIAL_SEEN', 'TOWER_GAP_SEEN',
  'FAIR_LIT', 'FAIR_GALLERY_RECORD', 'SLEIGH_MOVED', 'FACTORY_DONE', 'EXPRESS_SOLVED', 'SVETA_THAWED', 'SQUARE_STAR_LIT', 'CAGE_DONE', 'DEDUCED',
  'GATES_OPEN', 'CAVE_FOUND', 'CAVE_DONE', 'MIDNIGHT', 'MIDNIGHT_SQUARE',
  'MIDNIGHT_SQUARE_INTRO_SEEN',
  // план 2: ярмарка и фабрика
  'SQUARE_BAR_COASTER', 'SQUARE_BAR_HEARD', 'SQUARE_BAR_TOASTED', 'SQUARE_BAR_DUEL_WON',
  'FAIR_SNOWMAN_NOSE', 'FAIR_SHED_DUG', 'FAIR_HOOK_TAKEN', 'FAIR_DRIFT_BULB', 'FAIR_BLESK_HUNG', 'FAIR_BULBS_IN', 'FAIR_SHOW_SEEN', 'SQUARE_SEEN_FAIR', 'SQUARE_SEEN_FACTORY',
  'SQUARE_POST_STAMPED', 'SQUARE_POST_SENT', 'SQUARE_RINK_SKATES', 'SQUARE_RINK_OPEN',
  'SQUARE_MAP_FAIR', 'SQUARE_MAP_FACTORY', 'SQUARE_MAP_STAR', 'SQUARE_MAP_FOREST', 'SQUARE_MAP_CAVE',
  'FAIR_GIFT_STAR_GONE', 'SQUARE_GIFT_BELL_GONE', 'FACTORY_GIFT_WHEEL_GONE', 'FAIR_GIFT_HAT_GONE',
  'FACTORY_MEM_BELL', 'FACTORY_MEM_STAR', 'FACTORY_MEM_WHEEL', 'FACTORY_MEM_HAT',
  'FACTORY_ORDERS_DONE', 'FACTORY_INTRO', 'FACTORY_PRYANYA_FOUND', 'FACTORY_PRYANYA_HEARD', 'FACTORY_RECONCILED', 'FACTORY_SLEIGH_DEPARTED', 'FACTORY_PRYANYA_RODE', 'FACTORY_MARM_COCOA',
  'FACTORY_VALVE_ON', 'FACTORY_SACKS_DONE', 'FACTORY_SACKS_HELP', 'FACTORY_HINT_NOTED', 'FACTORY_STORAGE_OPEN',
  // план 3: вокзал и экспресс
  'STATION_BIN_SEARCHED', 'STATION_TURNSTILE_OPEN', 'EXPRESS_ENTERED', 'EXPRESS_BOARD_BRIEFED',
  'EXP_SAMOVAROVA_ASKED', 'EXP_FIFA_ASKED', 'EXP_PEACOCK_ASKED', 'EXP_PLOMBIR_ASKED', 'EXP_LEDENCHIK_ASKED',
  'EXP_SAMOVAROVA_CONFESSED', 'EXP_FIFA_CONFESSED', 'EXP_PEACOCK_CONFESSED', 'EXP_PLOMBIR_CONFESSED', 'EXP_LEDENCHIK_CONFESSED',
  'EXP_SAMOVAROVA_CLEARED', 'EXP_FIFA_CLEARED', 'EXP_PEACOCK_CLEARED', 'EXP_PLOMBIR_CLEARED', 'EXP_LEDENCHIK_CLEARED',
  'EXP_ACCUSED_SAMOVAROVA', 'EXP_ACCUSED_FIFA', 'EXP_ACCUSED_PEACOCK', 'EXP_ACCUSED_PLOMBIR', 'EXP_ACCUSED_LEDENCHIK',
  'EXPRESS_VERDICT', 'EXPRESS_BODY_MOVED', 'EXPRESS_BRYUZGIN_THAWED', 'EXPRESS_GUESTS_LEFT',
  'EXPRESS_VERDICT_EXPLAINED', 'EXPRESS_FIFA_STOOD',
  'EXPRESS_LINK_SAMPLE', 'EXPRESS_LINK_POUR', 'EXPRESS_LINK_ORDER', 'EXPRESS_LINK_THEFT',
  'EXPRESS_LINK_CRY', 'EXPRESS_LINK_SNOW', 'EXPRESS_LINK_PRANK', 'EXPRESS_VISITS_DONE', 'EXPRESS_LINK_ALONE',
  'EXPRESS_LEKHA_BRIEFED', 'EXPRESS_LINK_STAIN', 'EXPRESS_LINK_FROZEN', 'EXPRESS_LINK_TIME', 'EXPRESS_LINK_TEA', 'EXPRESS_LINK_SALT',
  'EXPRESS_LINK_FIFA', 'EXPRESS_LINK_PEACOCK', 'EXPRESS_LINK_PLOMBIR', 'EXPRESS_LINK_LEDENCHIK',
  // запертые купе: дверь осмотрена, дверь открыта, просьба услышана, шаги задач
  'EXP_SEEN_PEACOCK', 'EXP_SEEN_PLOMBIR', 'EXP_SEEN_FIFA', 'EXP_DOOR_PEACOCK', 'EXP_DOOR_PLOMBIR', 'EXP_DOOR_FIFA',
  'EXP_ASKED_KEY', 'EXP_ASKED_HEATER', 'EXP_ASKED_SHAPE', 'EXP_BUCKET_TAKEN', 'EXP_BUCKET_FILLED', 'EXP_PLOMBIR_COOLED',
  'EXP_HEATER_GOT', 'EXP_FEATHER_TAKEN', 'EXP_ICICLE_TAKEN', 'EXP_KEY_SHAPE', 'EXP_CANE_TAKEN', 'EXP_CANDY_KEY',
  // разговоры пассажиров между собой
  // Где пассажиры сейчас: ставит только movePassengers.
  'EXP_AT_TAIL', 'EXP_AT_ICE', 'EXP_AT_HAT', 'EXP_AT_KEY', 'EXP_AT_ALL', 'EXP_AT_GROMOV',
  'EXP_AWAY_SAMOVAROVA', 'EXP_AWAY_FIFA', 'EXP_AWAY_PEACOCK', 'EXP_AWAY_PLOMBIR', 'EXP_AWAY_LEDENCHIK',
  'EXP_GOSSIP_TAIL', 'EXP_GOSSIP_ICE', 'EXP_GOSSIP_HAT', 'EXP_GOSSIP_KEY', 'EXP_GOSSIP_ALL',
  // суфлёр Громов: голос за дверью, шаги к паролю, дверь, суфлёрская книга, маркиз ушёл к себе
  'EXP_LIST_SEEN', 'EXP_GROMOV_HEARD', 'EXP_GROMOV_ASKED', 'EXP_GROMOV_LIST', 'EXP_GROMOV_NAME', 'EXP_GROMOV_TOLD', 'EXP_GROMOV_TRADE',
  'EXP_GROMOV_FOIL', 'EXP_GROMOV_LIPSTICK', 'EXP_GROMOV_OPEN', 'EXP_GROMOV_BOOK', 'EXP_GROMOV_LEFT',
  // планы 4–5: клетка, озарение, лес, пещера, финал
  'CHAPEL_CAGED', 'CHAPEL_CAGE_INTRO_SEEN', 'FOREST_FORK_1', 'FOREST_FORK_2', 'FOREST_HEARD',
  // спор Сплетникова и Карины на площади (один раз)
  'SQUARE_GOSSIP_SEEN',
  'SQUARE_TOWN_BAR_TIME', 'SQUARE_TOWN_RAIL_TIME', 'SQUARE_TOWN_COMPARE', 'SQUARE_TOWN_HAIR', 'SQUARE_TOWN_PRESS',
  'SQUARE_TOWN_ORDER', 'SQUARE_TOWN_STAMP', 'SQUARE_TOWN_BATCH', 'SQUARE_TOWN_DELIVERED', 'SQUARE_TOWN_THANKS',
  'CAVE_PLAN_READ', 'CAVE_PICTURES_READ',
  'SQUARE_POST_STARTED', 'SQUARE_POST_HELD', 'SQUARE_POST_FORWARDED', 'SQUARE_POST_SORTED',
  'SQUARE_PRESS_SOURCE', 'SQUARE_PRESS_PRINTED', 'SQUARE_POND_TRACKS', 'SQUARE_POND_SCARF',
  'SQUARE_POND_PAIR', 'SQUARE_POND_INVITED',
  'GAME_COMPLETED',
  'SQUARE_SHADOW_SEEN', 'FAIR_SHADOW_SEEN', 'FACTORY_SHADOW_SEEN', 'STATION_SHADOW_SEEN', 'FOREST_SHADOW_SEEN',
] as const;
export type FlagId = typeof FLAG_IDS[number];

/** Приближённые экраны (головоломки и крупные планы). Регистрируются планами 2–4. */
export type PuzzleId = 'P-LATCH' | `P-ECHO-${1 | 2 | 3}` | 'P-FROST' | 'P-SIGNALS' | 'P-DUEL'
  | 'fridge' | 'P-GEN' | 'X1-GALLERY' | 'P-SACKS' | 'P-HIDE' | 'P-BAKE' | 'P-VERDICT' | 'P-CAGE' | 'P-LOCK15' | 'P-DEDUCE' | 'P-GEARS'
  | 'P-ASK-SAMOVAROVA' | 'P-ASK-FIFA' | 'P-ASK-PEACOCK' | 'P-ASK-PLOMBIR' | 'P-ASK-LEDENCHIK';

export type SpeakerId = 'ksyusha' | 'spitz' | 'snail' | 'vasilisa' | 'nika' | 'lekha' | 'sveta' | 'snowman' | 'owl'
  | 'tik' | 'tak' | 'pendulum' | 'vendor' | 'ball' | 'penguin' | 'crow' | 'konditer' | 'pryanya' | 'marmeladych'
  | 'bryuzgin' | 'samovarova' | 'fifa' | 'peacock' | 'plombir' | 'ledenchik' | 'gromov' | 'walrus' | 'minutkin' | 'vara'
  | 'lantern_keeper' | 'bell_busker' | 'orange_seller' | 'fair_guest_1' | 'fair_guest_2' | 'balloon_boy'
  | 'hmurych' | 'shkoda' | 'folga' | 'bar_guest' | 'skaters';
/** Реакция говорящего: определяет, какой портрет показать (characters.json → moods). Нет реакции = обычный портрет. */
export const MOOD_IDS = ['happy', 'sad', 'angry', 'surprised', 'scared', 'thinking', 'smug', 'embarrassed'] as const;
export type MoodId = typeof MOOD_IDS[number];
export type Facing = 'dr' | 'dl' | 'ur' | 'ul';
export type CursorKind = 'default' | 'hand' | 'eye' | 'gear' | 'talk' | 'exit' | 'walk' | 'sniff' | 'bark';

export const GAME_WIDTH = 1920;
export const GAME_HEIGHT = 1080;
export const INVENTORY_SIZE = 6;
