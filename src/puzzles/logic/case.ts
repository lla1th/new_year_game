import type { ClueId, ExpressClueId, FlagId, NoteId } from '../../game/data/types';

export const SUSPECT_IDS = ['samovarova', 'fifa', 'peacock', 'plombir', 'ledenchik'] as const;
export type SuspectId = typeof SUSPECT_IDS[number];

export const flagOf = (kind: 'ASKED' | 'CONFESSED' | 'CLEARED' | 'ACCUSED', id: SuspectId): FlagId =>
    (kind === 'ACCUSED' ? `EXP_ACCUSED_${id.toUpperCase()}` : `EXP_${id.toUpperCase()}_${kind}`) as FlagId;

export const noteFor = (id: SuspectId): NoteId => id === 'samovarova' || id === 'fifa' ? 'NOTE_M2F' : 'NOTE_M2';

/**
 * Главный вопрос каждому пассажиру. Его открывают находка (`clue`) и вывод предыдущего шага (`lead`):
 * ответ одного пассажира приводит к следующему (`docs/CASE_FILE.md` §5.3).
 */
export const TOPICS = [
    { who: 'samovarova', clue: 'CLUE_TEA', record: 'POUR', flag: 'EXP_SAMOVAROVA_CLEARED', lead: 'EXPRESS_LINK_STAIN' },
    { who: 'peacock', clue: 'CLUE_PEACOCK_PROGRAM', record: 'REHEARSAL', flag: 'EXP_PEACOCK_CONFESSED', lead: 'EXPRESS_LINK_POUR' },
    { who: 'plombir', clue: 'CLUE_SANDAL', record: 'SNOW', flag: 'EXP_PLOMBIR_CONFESSED', lead: 'EXPRESS_LINK_CRY' },
    { who: 'ledenchik', clue: 'CLUE_SNAPSHOT', record: 'PRANK', flag: 'EXP_LEDENCHIK_CONFESSED', lead: 'EXPRESS_LINK_SNOW' },
    { who: 'fifa', clue: 'CLUE_WATCH_HAT', record: 'THEFT', flag: 'EXP_FIFA_CONFESSED', lead: 'EXPRESS_LINK_PRANK' },
] as const satisfies readonly { who: SuspectId; clue: ExpressClueId; record: string; flag: FlagId; lead: FlagId }[];

export type Topic = typeof TOPICS[number];

const DETAILS = [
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

type CaseState = { hasClue(id: ClueId): boolean; hasFlag(flag: FlagId): boolean };

export function questionsFor(state: CaseState, who: SuspectId): Question[] {
    return [...TOPICS.filter(topic => state.hasFlag(topic.lead)), ...DETAILS]
        .filter(topic => topic.who === who && state.hasClue(topic.clue));
}

/** Есть ли вопрос по находкам, который этому пассажиру ещё не задавали. */
export function hasNewQuestion(state: CaseState & { hasSeenTalk(key: string): boolean }, who: SuspectId): boolean {
    return questionsFor(state, who).some(q => 'flag' in q ? !state.hasFlag(q.flag) : !state.hasSeenTalk(q.clue));
}

/** Почему главного вопроса ещё нет: рано по делу, не хватает находки или он уже доступен. */
export function topicStatus(state: CaseState, who: SuspectId): 'early' | 'search' | 'open' {
    const topic = TOPICS.find(item => item.who === who)!;
    if (state.hasFlag(topic.flag)) return 'open';
    if (!state.hasFlag(topic.lead)) return 'early';
    return state.hasClue(topic.clue) ? 'open' : 'search';
}
