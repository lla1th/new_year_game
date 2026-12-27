import type { TalkDef, TalkTopic } from '../data/schemas';
import type { GameStateModel } from '../../state/GameStateModel';
import { questionsFor, SUSPECT_IDS } from '../../puzzles/logic/case';

export const talkKey = (talkId: string, topicId: string): string => `${talkId}.${topicId}`;

const asList = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

/**
 * Темы, доступные сейчас: `when` — нужны все флаги, `unless` — скрыта при любом из флагов,
 * `level` — только в этих районах, `once` — только пока не просмотрена.
 */
export function availableTopics(def: TalkDef, talkId: string, state: GameStateModel): TalkTopic[] {
    return def.topics.filter(t => {
        if (!asList(t.when).every(f => state.hasFlag(f))) return false;
        if (asList(t.unless).some(f => state.hasFlag(f))) return false;
        if (t.level !== undefined && !t.level.includes(state.levelId)) return false;
        if (t.clue && !state.hasClue(t.clue)) return false;
        if (t.evidence && !SUSPECT_IDS.some(id => id === def.speaker && questionsFor(state, id).length > 0)) return false;
        if (t.once === true && state.hasSeenTalk(talkKey(talkId, t.id))) return false;
        return true;
    });
}

export function finishTopic(state: GameStateModel, talkId: string, topic: TalkTopic): void {
    if (topic.setFlag) state.setFlag(topic.setFlag);
    if (topicMarksSeen(topic)) state.markTalkSeen(talkKey(talkId, topic.id));
}

/** Просмотренной отмечается только тема `once`; подсказка и обычные повторяемые темы — никогда. */
export function topicMarksSeen(t: TalkTopic): boolean {
    return t.once === true;
}
