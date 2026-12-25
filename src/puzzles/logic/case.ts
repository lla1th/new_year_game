import type { ClueId, ExpressClueId, FlagId, NoteId } from '../../game/data/types';

export const SUSPECT_IDS = ['samovarova', 'fifa', 'peacock', 'plombir', 'ledenchik'] as const;
export type SuspectId = typeof SUSPECT_IDS[number];

export const flagOf = (kind: 'ASKED' | 'CONFESSED' | 'CLEARED' | 'ACCUSED', id: SuspectId): FlagId =>
    (kind === 'ACCUSED' ? `EXP_ACCUSED_${id.toUpperCase()}` : `EXP_${id.toUpperCase()}_${kind}`) as FlagId;

export const noteFor = (id: SuspectId): NoteId => id === 'samovarova' || id === 'fifa' ? 'NOTE_M2F' : 'NOTE_M2';

/** Показания доступны с момента обнаружения улики, независимо от нитей на доске. */
export const TOPICS = [
    { who: 'samovarova', clue: 'CLUE_TEA', record: 'POUR', flag: 'EXP_SAMOVAROVA_CLEARED' },
    { who: 'peacock', clue: 'CLUE_PEACOCK_PROGRAM', record: 'REHEARSAL', flag: 'EXP_PEACOCK_CONFESSED' },
    { who: 'plombir', clue: 'CLUE_SANDAL', record: 'SNOW', flag: 'EXP_PLOMBIR_CONFESSED' },
    { who: 'ledenchik', clue: 'CLUE_SNAPSHOT', record: 'PRANK', flag: 'EXP_LEDENCHIK_CONFESSED' },
    { who: 'fifa', clue: 'CLUE_WATCH_HAT', record: 'THEFT', flag: 'EXP_FIFA_CONFESSED' },
] as const satisfies readonly { who: SuspectId; clue: ExpressClueId; record: string; flag: FlagId }[];

export type Topic = typeof TOPICS[number];

const DETAILS = [
    { who: 'plombir', clue: 'CLUE_SLIPPERS' },
    { who: 'samovarova', clue: 'CLUE_DINNER_TICKET' },
    { who: 'samovarova', clue: 'CLUE_NAPKIN' },
    { who: 'fifa', clue: 'CLUE_SNOWFLAKE' },
    { who: 'peacock', clue: 'CLUE_STATION_TIME' },
    { who: 'ledenchik', clue: 'CLUE_STAIN' },
    { who: 'ledenchik', clue: 'CLUE_HOTDOG' },
    { who: 'samovarova', clue: 'CLUE_TEA_ORDER' },
    { who: 'samovarova', clue: 'CLUE_SALT' },
    { who: 'fifa', clue: 'CLUE_WATCH_CASE' },
    { who: 'fifa', clue: 'CLUE_HATBOX' },
    { who: 'peacock', clue: 'CLUE_CRY_STATEMENT' },
    { who: 'peacock', clue: 'CLUE_EARPLUGS' },
    { who: 'plombir', clue: 'CLUE_WET_TRACKS' },
    { who: 'plombir', clue: 'CLUE_SNAPSHOT' },
    { who: 'ledenchik', clue: 'CLUE_WRAPPER' },
    { who: 'ledenchik', clue: 'CLUE_CRACKER' },
] as const satisfies readonly { who: SuspectId; clue: ClueId }[];

export type Question = Topic | typeof DETAILS[number];

type CaseState = { readonly clues: readonly ClueId[] };

export function questionsFor(state: CaseState, who: SuspectId): Question[] {
    // В блокноте сохраняем порядок находок, чтобы не выделять главное показание.
    const questions = [...TOPICS, ...DETAILS].filter(topic => topic.who === who);
    return state.clues.flatMap(clue => questions.filter(topic => topic.clue === clue));
}
