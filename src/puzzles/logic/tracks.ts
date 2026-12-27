// P-ECHO-1…3 «След Василисы»: три тропы, следы под порошей. Нужна тропа, по которой ушла Василиса.
// Правила: docs/superpowers/specs/2026-12-22-forest-tracks-design.md

export type Side = 'left' | 'ahead' | 'right';
export const SIDES: readonly Side[] = ['left', 'ahead', 'right'];
export type Print = 'cat' | 'fox' | 'dog' | 'hare' | 'crow';

export interface Trail {
    /** Чьи следы; null — лап на тропе нет вовсе. */
    print: Print | null;
    /** Борозда рядом со следами (мешок или санки). */
    groove?: boolean;
    /** Следы идут к нам, а не от нас. */
    toward?: boolean;
}
export type Fork = 1 | 2 | 3;

export const FORKS: Readonly<Record<Fork, { answer: Side; trails: Readonly<Record<Side, Trail>> }>> = {
    1: { answer: 'right', trails: { left: { print: 'hare' }, ahead: { print: 'crow' }, right: { print: 'cat' } } },
    2: { answer: 'left', trails: { left: { print: 'cat' }, ahead: { print: 'dog' }, right: { print: 'fox' } } },
    3: { answer: 'ahead', trails: { left: { print: 'cat', toward: true }, ahead: { print: 'cat', groove: true }, right: { print: null, groove: true } } },
};

/** Сколько мест со следами на тропе и сколько из них надо расчистить, чтобы выбрать тропу. */
export const SPOTS = 5;
export const SPOTS_TO_CHOOSE = 2;

/** Почему тропа не подходит: чьи следы или что с ними не так. */
export type Reason = Exclude<Print, 'cat'> | 'toward' | 'sled';

export interface TracksState {
    fork: Fork;
    cleared: Readonly<Record<Side, readonly boolean[]>>;
    rejected: readonly Side[];
    solved: boolean;
    reason: Reason | null;
}

export function createTracks(fork: Fork): TracksState {
    const covered = Array.from({ length: SPOTS }, () => false);
    return { fork, cleared: { left: covered, ahead: covered, right: covered }, rejected: [], solved: false, reason: null };
}

export function clearSpot(state: TracksState, side: Side, spot: number): TracksState {
    if (state.solved || state.cleared[side][spot] !== false) return state;
    return { ...state, cleared: { ...state.cleared, [side]: state.cleared[side].map((v, i) => v || i === spot) } };
}

export function canChoose(state: TracksState, side: Side): boolean {
    return !state.solved && !state.rejected.includes(side) && state.cleared[side].filter(Boolean).length >= SPOTS_TO_CHOOSE;
}

export function reasonOf({ print, toward }: Trail): Reason | null {
    if (print === null) return 'sled';
    if (print !== 'cat') return print;
    return toward ? 'toward' : null;
}

/** Верная тропа решает загадку, неверная вычёркивается; остальное расчищенное остаётся. */
export function choose(state: TracksState, side: Side): TracksState {
    if (!canChoose(state, side)) return state;
    const { answer, trails } = FORKS[state.fork];
    if (side === answer) return { ...state, solved: true, reason: null };
    return { ...state, rejected: [...state.rejected, side], reason: reasonOf(trails[side]) };
}

/** Шпиц может вынюхать одну лишнюю тропу, пока не вычеркнута ни одна. */
export function canSniff(state: TracksState): boolean { return !state.solved && state.rejected.length === 0; }

export function sniff(state: TracksState): TracksState {
    if (!canSniff(state)) return state;
    const { answer, trails } = FORKS[state.fork];
    const side = SIDES.find(s => s !== answer)!;
    return { ...state, rejected: [side], reason: reasonOf(trails[side]) };
}
