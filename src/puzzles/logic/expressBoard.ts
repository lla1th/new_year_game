import { TOPICS, type SuspectId, type Topic } from './case';
import type { ExpressClueId, FlagId, SpeakerId } from '../../game/data/types';

export const CASE_CLUES = [
    'CLUE_STAIN', 'CLUE_NAPKIN', 'CLUE_HOTDOG', 'CLUE_TEA', 'CLUE_TEA_ORDER', 'CLUE_SALT',
    'CLUE_WATCH_HAT', 'CLUE_WATCH_CASE', 'CLUE_STATION_TIME', 'CLUE_CRY_STATEMENT', 'CLUE_PEACOCK_PROGRAM',
    'CLUE_EARPLUGS', 'CLUE_WET_TRACKS', 'CLUE_SANDAL', 'CLUE_SLIPPERS', 'CLUE_WRAPPER', 'CLUE_CRACKER',
    'CLUE_SNAPSHOT', 'CLUE_DINNER_TICKET', 'CLUE_SNOWFLAKE',
] as const satisfies readonly ExpressClueId[];

export type BoardNode = typeof CASE_CLUES[number] | 'TIME_STOPPED' | Topic['record'];

type Connection = {
    flag: FlagId;
    pair: readonly [BoardNode, BoardNode];
    conclusion: string;
    witness?: SpeakerId;
    /** Вывод имеет смысл только после этого шага: раньше доска просит подождать. */
    after?: FlagId;
};
/** Версия против пассажира: две улики убедительны, но вывод из них неверный. */
type Version = Connection & { who: SuspectId; refutedBy: FlagId };

/** Доказательства. Все нужны для вердикта; порядок задают `STAGES` и вопросы пассажирам (`TOPICS.lead`). */
export const CONNECTIONS: readonly Connection[] = [
    { flag: 'EXPRESS_LINK_SAMPLE', pair: ['CLUE_STAIN', 'CLUE_NAPKIN'], conclusion: 'sample' },
    { flag: 'EXPRESS_LINK_STAIN', pair: ['CLUE_NAPKIN', 'CLUE_HOTDOG'], conclusion: 'stain', witness: 'spitz' },
    { flag: 'EXPRESS_LINK_POUR', pair: ['POUR', 'CLUE_TEA'], conclusion: 'pour' },
    { flag: 'EXPRESS_LINK_CRY', pair: ['REHEARSAL', 'POUR'], conclusion: 'cry' },
    { flag: 'EXPRESS_LINK_SNOW', pair: ['SNOW', 'CLUE_SLIPPERS'], conclusion: 'snow' },
    { flag: 'EXPRESS_LINK_PRANK', pair: ['PRANK', 'CLUE_CRACKER'], conclusion: 'prank' },
    { flag: 'EXPRESS_LINK_THEFT', pair: ['THEFT', 'POUR'], conclusion: 'theft' },
    { flag: 'EXPRESS_LINK_TIME', pair: ['CLUE_WATCH_HAT', 'CLUE_STATION_TIME'], conclusion: 'time' },
    { flag: 'EXPRESS_LINK_FROZEN', pair: ['CLUE_SNOWFLAKE', 'POUR'], conclusion: 'frozen', after: 'EXPRESS_VISITS_DONE' },
    { flag: 'EXPRESS_LINK_ALONE', pair: ['CLUE_DINNER_TICKET', 'CLUE_SNOWFLAKE'], conclusion: 'alone', after: 'EXPRESS_LINK_FROZEN' },
];

export const VERSIONS: readonly Version[] = [
    { who: 'samovarova', flag: 'EXPRESS_LINK_SALT', pair: ['CLUE_SALT', 'CLUE_TEA_ORDER'], conclusion: 'salt', refutedBy: 'EXPRESS_LINK_POUR' },
    { who: 'peacock', flag: 'EXPRESS_LINK_PEACOCK', pair: ['CLUE_PEACOCK_PROGRAM', 'CLUE_CRY_STATEMENT'], conclusion: 'peacock', refutedBy: 'EXPRESS_LINK_CRY' },
    { who: 'plombir', flag: 'EXPRESS_LINK_PLOMBIR', pair: ['CLUE_WET_TRACKS', 'CLUE_SANDAL'], conclusion: 'plombir', refutedBy: 'EXPRESS_LINK_SNOW' },
    { who: 'ledenchik', flag: 'EXPRESS_LINK_LEDENCHIK', pair: ['CLUE_WRAPPER', 'CLUE_CRACKER'], conclusion: 'ledenchik', refutedBy: 'EXPRESS_LINK_PRANK' },
    { who: 'fifa', flag: 'EXPRESS_LINK_FIFA', pair: ['CLUE_WATCH_HAT', 'CLUE_WATCH_CASE'], conclusion: 'fifa', refutedBy: 'EXPRESS_LINK_THEFT' },
];

/** Вопросы дела по порядку. Текущий — первый, на который ещё нет ответа. */
export const STAGES = [
    { id: 'blood', needs: ['EXPRESS_LINK_SAMPLE', 'EXPRESS_LINK_STAIN'] },
    { id: 'tea', needs: ['EXPRESS_LINK_POUR'] },
    { id: 'cry', needs: ['EXPRESS_LINK_CRY'] },
    { id: 'snow', needs: ['EXPRESS_LINK_SNOW'] },
    { id: 'prank', needs: ['EXPRESS_LINK_PRANK'] },
    { id: 'theft', needs: ['EXPRESS_LINK_THEFT'] },
    { id: 'visits', needs: ['EXPRESS_VISITS_DONE'] },
    { id: 'frost', needs: ['EXPRESS_LINK_TIME', 'EXPRESS_LINK_FROZEN'] },
    { id: 'why', needs: ['EXPRESS_LINK_ALONE'] },
] as const satisfies readonly { id: string; needs: readonly FlagId[] }[];
export type StageId = typeof STAGES[number]['id'] | 'done';

export function stageOf(hasFlag: (flag: FlagId) => boolean): StageId {
    return STAGES.find(stage => !stage.needs.every(hasFlag))?.id ?? 'done';
}

// Беруши — безобидный ложный след: нитей у них нет.
const DECOYS: readonly BoardNode[] = ['CLUE_EARPLUGS'];
const ON_BOARD = new Set<BoardNode>([...CONNECTIONS, ...VERSIONS].flatMap<BoardNode>(edge => edge.pair).concat(DECOYS));

type BoardState = { hasFlag(flag: FlagId): boolean; hasClue(clue: ExpressClueId): boolean };

export function nodeAvailable(state: BoardState, node: BoardNode): boolean {
    if (node === 'TIME_STOPPED') return false;
    const topic = TOPICS.find(item => item.record === node);
    return topic ? state.hasFlag(topic.flag) : state.hasClue(node as ExpressClueId);
}

export function records(state: BoardState): BoardNode[] {
    const all: BoardNode[] = [...CASE_CLUES, ...TOPICS.map(t => t.record)];
    return all.filter(node => ON_BOARD.has(node) && nodeAvailable(state, node));
}

export function findConnection(state: BoardState, from: BoardNode, to: BoardNode): Connection | undefined {
    if (!nodeAvailable(state, from) || !nodeAvailable(state, to)) return;
    return [...CONNECTIONS, ...VERSIONS].find(({ pair: [a, b] }) => (a === from && b === to) || (a === to && b === from));
}

/** Карточки, которые ещё нужны: проверенные нити и версии против оправданных пассажиров уходят с глаз. */
export function activeRecords(state: BoardState): BoardNode[] {
    const open = new Set<BoardNode>([
        ...CONNECTIONS.filter(edge => !state.hasFlag(edge.flag)),
        ...VERSIONS.filter(version => !state.hasFlag(version.refutedBy)),
    ].flatMap(edge => edge.pair));
    return records(state).filter(node => open.has(node) || DECOYS.includes(node) && !state.hasFlag('EXPRESS_LINK_CRY'));
}

/** Кого можно обвинить с этой карточкой: версия собрана, и её ещё не опровергли. */
export function versionAgainst(state: BoardState, node: BoardNode): SuspectId | undefined {
    return VERSIONS.find(({ flag, refutedBy, pair }) =>
        pair.includes(node) && state.hasFlag(flag) && !state.hasFlag(refutedBy))?.who;
}

/** Пассажиры оправданы, а порядок событий ещё не восстановлен. Без записей суфлёра Громова его не восстановить. */
export function visitsOpen(state: BoardState): boolean {
    return stageOf(flag => state.hasFlag(flag)) === 'visits' && state.hasFlag('EXP_GROMOV_BOOK');
}

export function isCaseProven(state: BoardState): boolean {
    return stageOf(flag => state.hasFlag(flag)) === 'done';
}

// A pencil thread belongs to the player. It never counts as a proven deduction.
export type Thread = [BoardNode, BoardNode];

export function toggleThread(threads: Thread[], from: BoardNode, to: BoardNode): boolean {
    const index = threads.findIndex(([a, b]) => (a === from && b === to) || (a === to && b === from));
    if (index >= 0) {
        threads.splice(index, 1);
        return false;
    }
    threads.push([from, to]);
    return true;
}
