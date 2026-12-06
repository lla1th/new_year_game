import type { ExpressClueId, FlagId, SpeakerId } from '../../game/data/types';

export const CASE_CLUES = [
    'CLUE_STAIN', 'CLUE_NAPKIN', 'CLUE_HOTDOG', 'CLUE_TEA', 'CLUE_TEA_ORDER', 'CLUE_SALT',
    'CLUE_WATCH_HAT', 'CLUE_WATCH_CASE', 'CLUE_STATION_TIME', 'CLUE_CRY_STATEMENT', 'CLUE_PEACOCK_PROGRAM',
    'CLUE_EARPLUGS', 'CLUE_WET_TRACKS', 'CLUE_SANDAL', 'CLUE_SLIPPERS', 'CLUE_WRAPPER', 'CLUE_CRACKER',
    'CLUE_SNAPSHOT', 'CLUE_DINNER_TICKET',
] as const satisfies readonly ExpressClueId[];

export type BoardNode = typeof CASE_CLUES[number] | 'TIME_STOPPED';

type Connection = {
    flag: FlagId;
    pair: readonly [BoardNode, BoardNode];
    conclusion: string;
    witness?: SpeakerId;
    requires?: readonly ExpressClueId[];
};

export const CONNECTIONS: readonly Connection[] = [
    { flag: 'EXPRESS_LINK_STAIN', pair: ['CLUE_STAIN', 'CLUE_HOTDOG'], conclusion: 'stain', requires: ['CLUE_NAPKIN'], witness: 'spitz' },
    { flag: 'EXPRESS_LINK_TIME', pair: ['CLUE_WATCH_HAT', 'CLUE_STATION_TIME'], conclusion: 'time' },
    { flag: 'EXPRESS_LINK_TEA', pair: ['CLUE_TEA', 'TIME_STOPPED'], conclusion: 'tea', witness: 'samovarova' },
    { flag: 'EXPRESS_LINK_SALT', pair: ['CLUE_SALT', 'CLUE_TEA_ORDER'], conclusion: 'salt', witness: 'samovarova' },
    { flag: 'EXPRESS_LINK_FIFA', pair: ['CLUE_WATCH_HAT', 'CLUE_WATCH_CASE'], conclusion: 'fifa', witness: 'fifa' },
    { flag: 'EXPRESS_LINK_PEACOCK', pair: ['CLUE_PEACOCK_PROGRAM', 'TIME_STOPPED'], conclusion: 'peacock', requires: ['CLUE_CRY_STATEMENT'] },
    { flag: 'EXPRESS_LINK_PLOMBIR', pair: ['CLUE_SANDAL', 'CLUE_SLIPPERS'], conclusion: 'plombir' },
    { flag: 'EXPRESS_LINK_LEDENCHIK', pair: ['CLUE_WRAPPER', 'CLUE_CRACKER'], conclusion: 'ledenchik' },
];

export const VERDICT_LINKS: readonly FlagId[] = ['EXPRESS_LINK_STAIN', 'EXPRESS_LINK_TIME', 'EXPRESS_LINK_TEA'];

type BoardState = { hasFlag(flag: FlagId): boolean; hasClue(clue: ExpressClueId): boolean };

export function nodeAvailable(state: BoardState, node: BoardNode): boolean {
    if (node === 'TIME_STOPPED') return state.hasFlag('EXPRESS_LINK_TIME');
    if (node === 'CLUE_STAIN' && !state.hasClue('CLUE_NAPKIN')) return false;
    return state.hasClue(node);
}

export function findConnection(state: BoardState, from: BoardNode, to: BoardNode): Connection | undefined {
    if (!nodeAvailable(state, from) || !nodeAvailable(state, to)) return;
    return CONNECTIONS.find(({ pair: [a, b], requires }) =>
        ((a === from && b === to) || (a === to && b === from)) && (requires?.every(clue => state.hasClue(clue)) ?? true));
}

export function isCaseProven(state: BoardState): boolean {
    return VERDICT_LINKS.every(flag => state.hasFlag(flag));
}
