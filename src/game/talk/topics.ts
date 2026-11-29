import type { TalkDef, TalkTopic } from '../data/schemas';
import type { GameStateModel } from '../../state/GameStateModel';

export const talkKey = (talkId: string, topicId: string): string => `${talkId}.${topicId}`;

/** Темы, доступные сейчас: флаги when/unless, once — только пока не просмотрена. Районы темы не ограничивают. */
export function availableTopics(def: TalkDef, talkId: string, state: GameStateModel): TalkTopic[] {
    return def.topics.filter(t => {
        if (t.when !== undefined && !state.hasFlag(t.when)) return false;
        if (t.unless !== undefined && state.hasFlag(t.unless)) return false;
        if (t.once === true && state.hasSeenTalk(talkKey(talkId, t.id))) return false;
        return true;
    });
}

/** Просмотренной отмечается только тема `once`; подсказка и обычные повторяемые темы — никогда. */
export function topicMarksSeen(t: TalkTopic): boolean {
    return t.once === true;
}
