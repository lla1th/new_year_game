import type { ClueId } from '../../game/data/types';

export const MOMENTS = ['earlier', 'later'] as const;
export const WITNESSES = ['window', 'tree', 'platform'] as const;
type Moment = typeof MOMENTS[number];
type Witness = typeof WITNESSES[number];
export type Timeline = Partial<Record<Moment, Witness>>;

export function assignWitness(timeline: Timeline, moment: Moment, witness: Witness): Timeline {
    const next = { ...timeline, [moment]: witness };
    const other = moment === 'earlier' ? 'later' : 'earlier';
    if (next[other] === witness) delete next[other];
    return next;
}

export function checkTimeline({ earlier, later }: Timeline): 'ok' | 'incomplete' | 'untimed' | 'swapped' {
    if (!earlier || !later) return 'incomplete';
    if (earlier === 'tree' || later === 'tree') return 'untimed';
    return earlier === 'platform' && later === 'window' ? 'ok' : 'swapped';
}

/** Места на карте побега; верный путь: склад → ёлка → перрон → ворота (`docs/CASE_FILE.md` §2). */
export const PLACES = ['Ворота', 'Окно купе', 'Склад', 'Ёлка', 'Перрон'] as const;
const ESCAPE_ROUTE = [2, 3, 4, 0];

export function checkRoute(route: readonly number[]): 'ok' | 'incomplete' | 'wrong' {
    if (route.length < ESCAPE_ROUTE.length) return 'incomplete';
    return route.join() === ESCAPE_ROUTE.join() ? 'ok' : 'wrong';
}

const CAT_MARKERS: readonly ClueId[] = ['CLUE_CAT_HAT', 'CLUE_FUR', 'CLUE_GAP_FUR'];
export const DEDUCTION_CLUES: readonly ClueId[] = ['CLUE_CAGE', ...CAT_MARKERS, 'CLUE_SVETA', 'CLUE_PAWS'];

export function checkCatEvidence(picked: readonly ClueId[]): 'ok' | 'incomplete' | 'missing-tracks' | 'missing-identity' {
    const clues = new Set(picked);
    if (clues.size !== 2) return 'incomplete';
    if (!clues.has('CLUE_PAWS')) return 'missing-tracks';
    return CAT_MARKERS.some(clue => clues.has(clue)) ? 'ok' : 'missing-identity';
}
