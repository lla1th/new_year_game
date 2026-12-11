import { TOPICS, type Topic } from './case';
import type { ExpressClueId, FlagId, SpeakerId } from '../../game/data/types';

export const CASE_CLUES = [
    'CLUE_STAIN', 'CLUE_NAPKIN', 'CLUE_HOTDOG', 'CLUE_TEA', 'CLUE_TEA_ORDER', 'CLUE_SALT',
    'CLUE_WATCH_HAT', 'CLUE_WATCH_CASE', 'CLUE_STATION_TIME', 'CLUE_CRY_STATEMENT', 'CLUE_PEACOCK_PROGRAM',
    'CLUE_EARPLUGS', 'CLUE_WET_TRACKS', 'CLUE_SANDAL', 'CLUE_SLIPPERS', 'CLUE_WRAPPER', 'CLUE_CRACKER',
    'CLUE_SNAPSHOT', 'CLUE_DINNER_TICKET',
] as const satisfies readonly ExpressClueId[];

export type BoardNode = typeof CASE_CLUES[number] | 'TIME_STOPPED' | Topic['record'];

type Connection = {
    flag: FlagId;
    pair: readonly [BoardNode, BoardNode];
    conclusion: string;
    witness?: SpeakerId;
};

export const CONNECTIONS: readonly Connection[] = [
    { flag: 'EXPRESS_LINK_SAMPLE', pair: ['CLUE_STAIN', 'CLUE_NAPKIN'], conclusion: 'sample' },
    { flag: 'EXPRESS_LINK_POUR', pair: ['POUR', 'CLUE_TEA'], conclusion: 'pour' },
    { flag: 'EXPRESS_LINK_ORDER', pair: ['SALT', 'CLUE_TEA_ORDER'], conclusion: 'order' },
    { flag: 'EXPRESS_LINK_THEFT', pair: ['THEFT', 'CLUE_WATCH_CASE'], conclusion: 'theft' },
    { flag: 'EXPRESS_LINK_CRY', pair: ['REHEARSAL', 'CLUE_CRY_STATEMENT'], conclusion: 'cry' },
    { flag: 'EXPRESS_LINK_SNOW', pair: ['SNOW', 'CLUE_SLIPPERS'], conclusion: 'snow' },
    { flag: 'EXPRESS_LINK_PRANK', pair: ['PRANK', 'CLUE_CRACKER'], conclusion: 'prank' },
    { flag: 'EXPRESS_LINK_STAIN', pair: ['CLUE_NAPKIN', 'CLUE_HOTDOG'], conclusion: 'stain', witness: 'spitz' },
    { flag: 'EXPRESS_LINK_TIME', pair: ['CLUE_WATCH_HAT', 'CLUE_STATION_TIME'], conclusion: 'time' },
    { flag: 'EXPRESS_LINK_TEA', pair: ['CLUE_TEA', 'TIME_STOPPED'], conclusion: 'tea' },
    { flag: 'EXPRESS_LINK_SALT', pair: ['CLUE_SALT', 'CLUE_TEA_ORDER'], conclusion: 'salt' },
    { flag: 'EXPRESS_LINK_FIFA', pair: ['CLUE_WATCH_HAT', 'CLUE_WATCH_CASE'], conclusion: 'fifa' },
    { flag: 'EXPRESS_LINK_PEACOCK', pair: ['CLUE_PEACOCK_PROGRAM', 'TIME_STOPPED'], conclusion: 'peacock' },
    { flag: 'EXPRESS_LINK_PLOMBIR', pair: ['CLUE_SANDAL', 'CLUE_SLIPPERS'], conclusion: 'plombir' },
    { flag: 'EXPRESS_LINK_LEDENCHIK', pair: ['CLUE_WRAPPER', 'CLUE_CRACKER'], conclusion: 'ledenchik' },
];

export const VERDICT_LINKS: readonly FlagId[] = CONNECTIONS.map(edge => edge.flag);

type BoardState = { hasFlag(flag: FlagId): boolean; hasClue(clue: ExpressClueId): boolean };

export function nodeAvailable(state: BoardState, node: BoardNode): boolean {
    if (node === 'TIME_STOPPED') return state.hasFlag('EXPRESS_LINK_TIME');
    const topic = TOPICS.find(item => item.record === node);
    return topic ? state.hasFlag(topic.flag) : state.hasClue(node as ExpressClueId);
}

export function records(state: BoardState): BoardNode[] {
    const all: BoardNode[] = [...CASE_CLUES, ...TOPICS.map(t => t.record), 'TIME_STOPPED'];
    return all.filter(node => nodeAvailable(state, node));
}

export function findConnection(state: BoardState, from: BoardNode, to: BoardNode): Connection | undefined {
    if (!nodeAvailable(state, from) || !nodeAvailable(state, to)) return;
    return CONNECTIONS.find(({ pair: [a, b] }) => (a === from && b === to) || (a === to && b === from));
}

export function isCaseProven(state: BoardState): boolean {
    return VERDICT_LINKS.every(flag => state.hasFlag(flag));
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
