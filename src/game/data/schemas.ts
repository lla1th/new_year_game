import type { ClueId, FlagId, ItemId, LevelId, MoodId, SpeakerId } from './types';

export interface CharactersFile {
    names: Record<SpeakerId, string>;
    portraits: Partial<Record<SpeakerId, string>>;                    // обычный портрет
    moods?: Partial<Record<SpeakerId, Partial<Record<MoodId, string>>>>;   // портреты реакций; нет файла → обычный портрет
}
export interface ItemDef { icon: string; nameKey: string; inspectKey: string }
export type ItemsFile = Record<ItemId, ItemDef>;
/** `mood` у выбора — реакция Ксюши, когда она произносит этот вариант; `reply.mood` — реакция отвечающего. */
export interface DialogChoice { key: string; mood?: MoodId; reply?: { speaker: SpeakerId; key: string; mood?: MoodId }; correct?: boolean }
export interface DialogLine { speaker: SpeakerId; key: string; mood?: MoodId; choices?: DialogChoice[]; retry?: boolean }
export type DialogsFile = Record<string, DialogLine[]>;

/** Тема меню разговоров (SCRIPT §12а). */
export interface TalkTopic {
    id: string;                 // 'clock' → ключ просмотра `${talkId}.${id}`
    menuKey: string;            // `talk.<talk>.<id>.menu`
    dialog?: string;            // id в dialogs.json (нет у темы-подсказки)
    evidence?: true;            // «Спросить о находке»: видна при наличии подходящей улики; диалога нет
    setFlag?: FlagId;           // результат выбранного разговора после последней реплики
    clue?: ClueId;              // тема открывается этой находкой
    hint?: true;                // тема «Что делать дальше»: выдаёт ступень подсказки
    once?: true;
    chat?: true;                // болтовня: в меню одна кнопка «Просто поболтать», выдаёт первую непросмотренную
    when?: FlagId | FlagId[];     // нужны все флаги
    unless?: FlagId | FlagId[];   // тема скрыта, если стоит любой из флагов
    level?: LevelId[];            // только в этих районах (нет поля — везде)
}
export interface TalkDef {
    speaker: SpeakerId;
    topics: TalkTopic[];
    idle?: string;              // фраза вместо пустого меню, когда говорить не о чем
}
/** Чем кончился разговор: игрок хочет показать находку или говорить было не о чем. */
export type TalkResult = 'evidence' | 'idle' | void;
export type TalksFile = Record<string, TalkDef>;


