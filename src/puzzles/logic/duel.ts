/**
 * «Ворчливая кружка» — дуэль с Хмурычем за полынным взваром. Он сам по кругу отворачивается, следит и дремлет, а Ксюша
 * выбирает момент: ждать можно сколько угодно, взгляд всегда кончается. Удачная хитрость «отдыхает» две кружки,
 * поэтому часть кружек приходится пить самой — лучше слабые и у него на глазах. Насовсем проиграть нельзя.
 */
export type Tell = 'polish' | 'sniff' | 'yawn';
export type Mood = 'away' | 'watch' | 'asleep';
export const ACTIONS = ['drink', 'pour', 'swap', 'toast'] as const;
export type Action = typeof ACTIONS[number];

export const MOOD_OF: Record<Tell, Mood> = { polish: 'away', sniff: 'watch', yawn: 'asleep' };
/** Когда хитрость проходит: отлить можно, если он не смотрит; подлить ему — только если задремал. */
const SAFE: Record<'pour' | 'swap', readonly Mood[]> = { pour: ['away', 'asleep'], swap: ['asleep'] };

export const GIGGLE_LIMIT = 6;
export const SOFT_GOAL = 20;
export const TOASTS = 2;
const TOAST_RELIEF = 2;
/** Сколько следующих кружек Шкода жуёт, а Хмурыч не дремлет. */
export const REST = 2;

/** Крепость кружек, по кругу; ближайшие видны игроку. */
export const CUPS: readonly (1 | 2 | 3)[] = [2, 1, 3, 2, 1, 3, 3, 1, 2];
export const cupAt = (round: number): number => CUPS[round % CUPS.length];

export interface DuelState {
    round: number; giggle: number; soft: number; toasts: number;
    /** Кружек до следующей хитрости: Шкода жуёт / Хмурыч выспался. */ chew: number; awake: number;
    status: 'playing' | 'won' | 'lost';
}

export const createDuel = (soft = 0): DuelState =>
    ({ round: 0, giggle: 0, soft, toasts: TOASTS, chew: 0, awake: 0, status: 'playing' });

/** После «Хихик!» наливают заново, но Хмурыч остаётся наполовину размякшим. */
export const pourAgain = (s: DuelState): DuelState => createDuel(Math.floor(s.soft / 2));

export const TELL_MS = 2200;
export const HOLD_MS: Record<Mood, number> = { away: 6200, watch: 4800, asleep: 6200 };
/** Нажала на миг позже, чем он обернулся, — засчитываем. */
export const GRACE_MS = 800;

/** Чем Хмурыч занят над этой кружкой, по кругу: выспавшийся не зевает. */
export const loopOf = (s: DuelState): Tell[] => {
    const all: Tell[] = s.awake ? ['polish', 'sniff'] : ['polish', 'sniff', 'yawn'];
    const from = s.round % all.length;
    return [...all.slice(from), ...all.slice(0, from)];
};

/** Что он делает через `ms` после того, как налили: сначала примета (`turning`), потом само состояние. */
export function lookAt(s: DuelState, ms: number): { tell: Tell; mood: Mood; turning: boolean } {
    const loop = loopOf(s), span = (t: Tell) => TELL_MS + HOLD_MS[MOOD_OF[t]];
    let left = Math.max(0, ms) % loop.reduce((sum, t) => sum + span(t), 0);
    for (const tell of loop) {
        if (left < span(tell)) return { tell, mood: MOOD_OF[tell], turning: left < TELL_MS };
        left -= span(tell);
    }
    throw new Error('пустой круг');
}

/** Состояние, по которому судим нажатие: только что кончившееся безопасное ещё действует. */
export function moodFor(s: DuelState, action: Action, ms: number): Mood {
    const now = lookAt(s, ms).mood, before = lookAt(s, ms - GRACE_MS).mood;
    return action === 'pour' || action === 'swap'
        ? (!SAFE[action].includes(now) && SAFE[action].includes(before) ? before : now) : now;
}

export function canPlay(s: DuelState, action: Action): boolean {
    if (s.status !== 'playing') return false;
    if (action === 'toast') return s.toasts > 0 && s.giggle > 0;
    return action === 'pour' ? s.chew === 0 : action === 'swap' ? s.awake === 0 : true;
}

export function play(s: DuelState, action: Action, mood: Mood): { state: DuelState; caught: boolean } {
    if (!canPlay(s, action)) return { state: s, caught: false };
    if (action === 'toast') return { state: { ...s, toasts: s.toasts - 1, giggle: Math.max(0, s.giggle - TOAST_RELIEF) }, caught: false };
    const strength = cupAt(s.round);
    const caught = action !== 'drink' && !SAFE[action].includes(mood);
    const giggle = s.giggle + (action === 'drink' || caught ? strength : 0);
    // Честный глоток у него на глазах трогает Хмурыча сильнее.
    const soft = s.soft + (caught ? 0 : action === 'swap' ? 2 * strength : strength + (action === 'drink' && mood === 'watch' ? 1 : 0));
    const rest = (now: number, used: boolean) => used && !caught ? REST : Math.max(0, now - 1);
    // Обе шкалы полны сразу — победа: сначала размяк он.
    const status = soft >= SOFT_GOAL ? 'won' : giggle >= GIGGLE_LIMIT ? 'lost' : 'playing';
    return { state: { ...s, round: s.round + 1, giggle, soft, chew: rest(s.chew, action === 'pour'), awake: rest(s.awake, action === 'swap'), status }, caught };
}
