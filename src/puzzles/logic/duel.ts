/**
 * «Ворчливая кружка» — дуэль с Хмурычем за полынным взваром. Правила без случайностей: примета перед каждой кружкой
 * честно говорит, что сделает бармен, пока Ксюша решает, пить ей или схитрить. Проигрыша нет: хихикнула — начинаем сначала.
 */
export type Tell = 'polish' | 'sniff' | 'yawn';
export type Mood = 'away' | 'watch' | 'asleep';
export const ACTIONS = ['drink', 'pour', 'swap', 'toast'] as const;
export type Action = typeof ACTIONS[number];

export const MOOD_OF: Record<Tell, Mood> = { polish: 'away', sniff: 'watch', yawn: 'asleep' };
/** Когда хитрость проходит: отлить можно, если он не смотрит; подлить ему — только если задремал. */
const SAFE: Record<'pour' | 'swap', readonly Mood[]> = { pour: ['away', 'asleep'], swap: ['asleep'] };

export const GIGGLE_LIMIT = 5;
export const SOFT_GOAL = 16;
export const TOASTS = 2;
const TOAST_RELIEF = 2;

export interface Round { tell: Tell; strength: 1 | 2 | 3 }
export const ROUNDS: readonly Round[] = [
    { tell: 'polish', strength: 2 }, { tell: 'sniff', strength: 1 }, { tell: 'yawn', strength: 2 },
    { tell: 'sniff', strength: 2 }, { tell: 'polish', strength: 3 }, { tell: 'yawn', strength: 1 },
    { tell: 'sniff', strength: 1 }, { tell: 'polish', strength: 2 }, { tell: 'yawn', strength: 3 },
];

export interface DuelState {
    round: number; giggle: number; soft: number; toasts: number;
    /** Приметы, смысл которых Ксюша уже видела. */ learned: readonly Tell[];
    status: 'playing' | 'won' | 'lost';
}

export const createDuel = (learned: readonly Tell[] = []): DuelState =>
    ({ round: 0, giggle: 0, soft: 0, toasts: TOASTS, learned, status: 'playing' });

export const roundOf = (s: DuelState): Round => ROUNDS[s.round % ROUNDS.length];

export function play(s: DuelState, action: Action): { state: DuelState; caught: boolean } {
    if (s.status !== 'playing') return { state: s, caught: false };
    if (action === 'toast') {
        if (!s.toasts || !s.giggle) return { state: s, caught: false };
        return { state: { ...s, toasts: s.toasts - 1, giggle: Math.max(0, s.giggle - TOAST_RELIEF) }, caught: false };
    }
    const { tell, strength } = roundOf(s);
    const caught = action !== 'drink' && !SAFE[action].includes(MOOD_OF[tell]);
    const giggle = s.giggle + (action === 'drink' || caught ? strength : 0);
    const soft = s.soft + (caught ? 0 : action === 'swap' ? 2 * strength : strength);
    const learned = s.learned.includes(tell) ? s.learned : [...s.learned, tell];
    // Обе шкалы полны сразу — победа: сначала размяк он.
    const status = soft >= SOFT_GOAL ? 'won' : giggle >= GIGGLE_LIMIT ? 'lost' : 'playing';
    return { state: { ...s, round: s.round + 1, giggle, soft, learned, status }, caught };
}
