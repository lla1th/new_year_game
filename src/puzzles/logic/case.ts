import type { ExpressClueId, FlagId, NoteId } from '../../game/data/types';

export const SUSPECT_IDS = ['samovarova', 'fifa', 'peacock', 'plombir', 'ledenchik'] as const;
export type SuspectId = typeof SUSPECT_IDS[number];

export const flagOf = (kind: 'ASKED' | 'CONFESSED' | 'CLEARED' | 'ACCUSED', id: SuspectId): FlagId =>
    (kind === 'ACCUSED' ? `EXP_ACCUSED_${id.toUpperCase()}` : `EXP_${id.toUpperCase()}_${kind}`) as FlagId;

export const noteFor = (id: SuspectId): NoteId => id === 'samovarova' || id === 'fifa' ? 'NOTE_M2F' : 'NOTE_M2';

// Each topic has its own source. A statement is available only after the actual conversation.
export const TOPICS = [
    { who: 'samovarova', clue: 'CLUE_SALT', record: 'SALT', flag: 'EXP_SAMOVAROVA_CONFESSED' },
    { who: 'samovarova', clue: 'CLUE_TEA', record: 'POUR', flag: 'EXP_SAMOVAROVA_CLEARED' },
    { who: 'fifa', clue: 'CLUE_WATCH_HAT', record: 'THEFT', flag: 'EXP_FIFA_CONFESSED' },
    { who: 'peacock', clue: 'CLUE_PEACOCK_PROGRAM', record: 'REHEARSAL', flag: 'EXP_PEACOCK_CONFESSED' },
    { who: 'plombir', clue: 'CLUE_SANDAL', record: 'SNOW', flag: 'EXP_PLOMBIR_CONFESSED' },
    { who: 'ledenchik', clue: 'CLUE_WRAPPER', record: 'PRANK', flag: 'EXP_LEDENCHIK_CONFESSED' },
] as const satisfies readonly { who: SuspectId; clue: ExpressClueId; record: string; flag: FlagId }[];

export type Topic = typeof TOPICS[number];

const DETAILS = [
    { who: 'samovarova', clue: 'CLUE_TEA_ORDER' },
    { who: 'fifa', clue: 'CLUE_WATCH_CASE' },
    { who: 'peacock', clue: 'CLUE_CRY_STATEMENT' },
    { who: 'peacock', clue: 'CLUE_EARPLUGS' },
    { who: 'plombir', clue: 'CLUE_WET_TRACKS' },
    { who: 'plombir', clue: 'CLUE_SNAPSHOT' },
    { who: 'ledenchik', clue: 'CLUE_CRACKER' },
] as const;

export type Question = Topic | typeof DETAILS[number];

export function questionsFor(state: { hasClue(id: ExpressClueId): boolean }, who: SuspectId) {
    return [...TOPICS, ...DETAILS].filter(topic => topic.who === who && state.hasClue(topic.clue));
}
